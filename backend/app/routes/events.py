from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime, timedelta
from typing import List
from supabase import Client

from app.core.dependencies import get_current_user
from app.core.database import get_db
from app.schemas.schemas import (
    BloodEvent,
    BloodEventRegistrationResponse,
    BloodEventResponse,
    BloodEventUpdate,
)

router = APIRouter(prefix="/events", tags=["events"])


def _missing_optional_registration_column(error: Exception) -> bool:
    message = str(error).lower()
    return (
        "blood_event_registrations" in message
        and (
            "donated" in message
            or "donated_units" in message
            or "donation_marked_at" in message
        )
        and ("schema cache" in message or "pgrst204" in message)
    )


def _recalculate_registered_count(db: Client, event_id: str) -> int:
    registrations = (
        db.table("blood_event_registrations")
        .select("id")
        .eq("event_id", event_id)
        .execute()
    )
    count = len(registrations.data or [])
    db.table("blood_events").update({"registered_donors": count}).eq("id", event_id).execute()
    return count


def _inventory_status_from_units(units_available: int) -> str:
    if units_available <= 0:
        return "critical"
    if units_available <= 20:
        return "low"
    return "sufficient"


def _adjust_inventory(db: Client, hospital_id: str, blood_group: str, delta_units: float) -> dict:
    inventory_response = (
        db.table("blood_inventory")
        .select("*")
        .eq("hospital_id", hospital_id)
        .eq("blood_group", blood_group)
        .limit(1)
        .execute()
    )
    inventory_row = (inventory_response.data or [None])[0]
    if inventory_row:
        updated_units = max(0, int(inventory_row.get("units_available", 0)) + int(delta_units))
        updated = (
            db.table("blood_inventory")
            .update({
                "units_available": updated_units,
                "status": _inventory_status_from_units(updated_units),
            })
            .eq("id", inventory_row["id"])
            .execute()
        )
        return updated.data[0]

    inserted = (
        db.table("blood_inventory")
        .insert(
            {
                "hospital_id": hospital_id,
                "blood_group": blood_group,
                "units_available": max(0, int(delta_units)),
                "units_reserved": 0,
                "expiry_date": (datetime.utcnow() + timedelta(days=365)).isoformat(),
                "status": _inventory_status_from_units(max(0, int(delta_units))),
            }
        )
        .execute()
    )
    return inserted.data[0]


@router.post("/", response_model=BloodEventResponse)
async def create_event(event_data: BloodEvent, db: Client = Depends(get_db)):
    """Create a blood donation event"""
    try:
        response = (
            db.table("blood_events")
            .insert(
                {
                    "hospital_id": event_data.hospital_id,
                    "title": event_data.title,
                    "event_date": event_data.event_date.isoformat(),
                    "location": event_data.location,
                    "description": event_data.description,
                    "expected_donors": event_data.expected_donors,
                    "registered_donors": 0,
                    "status": "active",
                }
            )
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to create event",
            )

        return BloodEventResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.post("/{event_id}/register", response_model=BloodEventRegistrationResponse)
async def register_for_event(
    event_id: str,
    current_user=Depends(get_current_user),
    db: Client = Depends(get_db),
):
    """Register the current user for a blood donation event."""
    try:
        event_response = db.table("blood_events").select("*").eq("id", event_id).execute()
        if not event_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        existing = (
            db.table("blood_event_registrations")
            .select("id")
            .eq("event_id", event_id)
            .eq("user_id", current_user["id"])
            .execute()
        )
        if existing.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You are already registered for this event",
            )

        donor_profile = (
            db.table("donor_profiles")
            .select("blood_group")
            .eq("user_id", current_user["id"])
            .limit(1)
            .execute()
        )

        event = event_response.data[0]
        # Use a compatibility-safe snapshot on insert. If donation tracking columns
        # exist, DB defaults will fill them; if they don't, insert still succeeds.
        snapshot = {
            "event_id": event_id,
            "user_id": current_user["id"],
            "user_name": current_user.get("name", "Unknown"),
            "user_email": current_user.get("email", "Unknown"),
            "user_phone": current_user.get("phone", "Unknown"),
            "user_address": current_user.get("address", "Unknown"),
            "user_role": current_user.get("role", "donor"),
            "blood_group": donor_profile.data[0]["blood_group"] if donor_profile.data else None,
        }

        insert_response = db.table("blood_event_registrations").insert(snapshot).execute()

        if not insert_response.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to register for event",
            )

        _recalculate_registered_count(db, event_id)
        registration = insert_response.data[0]
        return BloodEventRegistrationResponse(
            id=registration["id"],
            event_id=event_id,
            event_title=event["title"],
            hospital_id=event["hospital_id"],
            user_id=registration["user_id"],
            user_name=registration["user_name"],
            user_email=registration["user_email"],
            user_phone=registration["user_phone"],
            user_address=registration["user_address"],
            user_role=registration["user_role"],
            blood_group=registration.get("blood_group"),
            donated=registration.get("donated", False),
            donated_units=registration.get("donated_units", 0),
            donation_marked_at=registration.get("donation_marked_at"),
            created_at=registration["created_at"],
            updated_at=registration["updated_at"],
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/{event_id}/registrations", response_model=List[BloodEventRegistrationResponse])
async def get_event_registrations(event_id: str, db: Client = Depends(get_db)):
    """Get all registrations for a single event."""
    try:
        event_response = db.table("blood_events").select("*").eq("id", event_id).execute()
        if not event_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        registrations = (
            db.table("blood_event_registrations")
            .select("*")
            .eq("event_id", event_id)
            .order("created_at", desc=False)
            .execute()
        )

        event = event_response.data[0]
        return [
            BloodEventRegistrationResponse(
                id=row["id"],
                event_id=row["event_id"],
                event_title=event["title"],
                hospital_id=event["hospital_id"],
                user_id=row["user_id"],
                user_name=row["user_name"],
                user_email=row["user_email"],
                user_phone=row["user_phone"],
                user_address=row["user_address"],
                user_role=row["user_role"],
                blood_group=row.get("blood_group"),
                donated=row.get("donated", False),
                donated_units=row.get("donated_units", 0),
                donation_marked_at=row.get("donation_marked_at"),
                created_at=row["created_at"],
                updated_at=row["updated_at"],
            )
            for row in (registrations.data or [])
        ]

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/hospital/{hospital_id}/registrations", response_model=List[BloodEventRegistrationResponse])
async def get_hospital_event_registrations(hospital_id: str, db: Client = Depends(get_db)):
    """Get all registrations for events created by a hospital."""
    try:
        events_response = (
            db.table("blood_events")
            .select("id,title,hospital_id")
            .eq("hospital_id", hospital_id)
            .execute()
        )
        event_rows = events_response.data or []
        if not event_rows:
            return []

        event_ids = [row["id"] for row in event_rows]
        registrations = (
            db.table("blood_event_registrations")
            .select("*")
            .in_("event_id", event_ids)
            .order("created_at", desc=False)
            .execute()
        )

        titles_by_id = {row["id"]: row["title"] for row in event_rows}
        return [
            BloodEventRegistrationResponse(
                id=row["id"],
                event_id=row["event_id"],
                event_title=titles_by_id.get(row["event_id"], "Unknown Event"),
                hospital_id=hospital_id,
                user_id=row["user_id"],
                user_name=row["user_name"],
                user_email=row["user_email"],
                user_phone=row["user_phone"],
                user_address=row["user_address"],
                user_role=row["user_role"],
                blood_group=row.get("blood_group"),
                donated=row.get("donated", False),
                donated_units=row.get("donated_units", 0),
                donation_marked_at=row.get("donation_marked_at"),
                created_at=row["created_at"],
                updated_at=row["updated_at"],
            )
            for row in (registrations.data or [])
        ]

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/registrations/mine", response_model=List[BloodEventRegistrationResponse])
async def get_my_event_registrations(
    current_user=Depends(get_current_user), db: Client = Depends(get_db)
):
    """Get registrations made by the current user."""
    try:
        response = (
            db.table("blood_event_registrations")
            .select("*")
            .eq("user_id", current_user["id"])
            .order("created_at", desc=False)
            .execute()
        )

        event_ids = [row["event_id"] for row in (response.data or [])]
        event_map = {}
        if event_ids:
            events_response = db.table("blood_events").select("id,title,hospital_id").in_("id", event_ids).execute()
            event_map = {row["id"]: row for row in (events_response.data or [])}

        return [
            BloodEventRegistrationResponse(
                id=row["id"],
                event_id=row["event_id"],
                event_title=event_map.get(row["event_id"], {}).get("title", "Unknown Event"),
                hospital_id=event_map.get(row["event_id"], {}).get("hospital_id", ""),
                user_id=row["user_id"],
                user_name=row["user_name"],
                user_email=row["user_email"],
                user_phone=row["user_phone"],
                user_address=row["user_address"],
                user_role=row["user_role"],
                blood_group=row.get("blood_group"),
                donated=row.get("donated", False),
                donated_units=row.get("donated_units", 0),
                donation_marked_at=row.get("donation_marked_at"),
                created_at=row["created_at"],
                updated_at=row["updated_at"],
            )
            for row in (response.data or [])
        ]

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.post("/registrations/{registration_id}/donated", response_model=BloodEventRegistrationResponse)
async def mark_registration_donated(
    registration_id: str,
    current_user=Depends(get_current_user),
    db: Client = Depends(get_db),
):
    """Mark a registered donor as donated and add units to inventory."""
    try:
        registration_response = (
            db.table("blood_event_registrations")
            .select("*")
            .eq("id", registration_id)
            .limit(1)
            .execute()
        )
        if not registration_response.data:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Registration not found")

        registration = registration_response.data[0]
        event_response = db.table("blood_events").select("*").eq("id", registration["event_id"]).limit(1).execute()
        if not event_response.data:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

        event = event_response.data[0]
        if current_user.get("role") == "hospital":
            hospital_profile = (
                db.table("hospital_profiles")
                .select("id")
                .eq("user_id", current_user["id"])
                .limit(1)
                .execute()
            )
            if not hospital_profile.data or hospital_profile.data[0]["id"] != event["hospital_id"]:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Hospital access required")
        elif current_user.get("role") != "admin":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Hospital access required")

        if registration.get("donated"):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Donation already recorded")

        donor_profile = (
            db.table("donor_profiles")
            .select("id,blood_group")
            .eq("user_id", registration["user_id"])
            .limit(1)
            .execute()
        )
        if not donor_profile.data:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Donor profile not found")

        donor_profile_row = donor_profile.data[0]
        blood_group = registration.get("blood_group") or donor_profile_row.get("blood_group")
        if not blood_group:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Blood group missing")

        db.table("blood_donations").insert(
            {
                "donor_id": donor_profile_row["id"],
                "hospital_id": event["hospital_id"],
                "blood_group": blood_group,
                "units_donated": 1,
                "donation_date": datetime.utcnow().isoformat(),
                "status": "completed",
            }
        ).execute()

        try:
            updated_registration = (
                db.table("blood_event_registrations")
                .update(
                    {
                        "donated": True,
                        "donated_units": 1,
                        "donation_marked_at": datetime.utcnow().isoformat(),
                    }
                )
                .eq("id", registration_id)
                .execute()
            )
            row = updated_registration.data[0]
        except Exception as update_error:
            if not _missing_optional_registration_column(update_error):
                raise

            # Schema fallback: keep operational flow working even if tracking columns are unavailable.
            refreshed = (
                db.table("blood_event_registrations")
                .select("*")
                .eq("id", registration_id)
                .limit(1)
                .execute()
            )
            if not refreshed.data:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Registration not found")
            row = refreshed.data[0]

        _adjust_inventory(db, event["hospital_id"], blood_group, 1)
        _recalculate_registered_count(db, event["id"])

        return BloodEventRegistrationResponse(
            id=row["id"],
            event_id=row["event_id"],
            event_title=event["title"],
            hospital_id=event["hospital_id"],
            user_id=row["user_id"],
            user_name=row["user_name"],
            user_email=row["user_email"],
            user_phone=row["user_phone"],
            user_address=row["user_address"],
            user_role=row["user_role"],
            blood_group=row.get("blood_group"),
            donated=row.get("donated", True),
            donated_units=row.get("donated_units", 1),
            donation_marked_at=row.get("donation_marked_at") or datetime.utcnow().isoformat(),
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/active", response_model=List[BloodEventResponse])
async def get_active_events(db: Client = Depends(get_db)):
    """Get all active blood donation events"""
    try:
        response = (
            db.table("blood_events")
            .select("*")
            .eq("status", "active")
            .order("event_date", desc=False)
            .execute()
        )

        return [BloodEventResponse(**event) for event in response.data]

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/hospital/{hospital_id}", response_model=List[BloodEventResponse])
async def get_hospital_events(hospital_id: str, db: Client = Depends(get_db)):
    """Get events created by a hospital"""
    try:
        response = (
            db.table("blood_events")
            .select("*")
            .eq("hospital_id", hospital_id)
            .order("event_date", desc=False)
            .execute()
        )

        return [BloodEventResponse(**event) for event in response.data]

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.put("/{event_id}", response_model=BloodEventResponse)
async def update_event(
    event_id: str, payload: BloodEventUpdate, db: Client = Depends(get_db)
):
    """Update blood donation event"""
    try:
        update_data = payload.model_dump(exclude_none=True)
        if "event_date" in update_data and update_data["event_date"] is not None:
            update_data["event_date"] = update_data["event_date"].isoformat()

        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No update fields provided",
            )

        response = (
            db.table("blood_events")
            .update(update_data)
            .eq("id", event_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        return BloodEventResponse(**response.data[0])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.delete("/{event_id}")
async def delete_event(event_id: str, db: Client = Depends(get_db)):
    """Delete blood donation event"""
    try:
        existing = (
            db.table("blood_events")
            .select("id")
            .eq("id", event_id)
            .execute()
        )

        if not existing.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        db.table("blood_events").delete().eq("id", event_id).execute()
        return {"message": "Event deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )
