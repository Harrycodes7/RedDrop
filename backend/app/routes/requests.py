from fastapi import APIRouter, Body, Depends, HTTPException, Query, status as http_status
from typing import List, Optional
from supabase import Client

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.schemas.schemas import BloodRequest, BloodRequestResponse, ReceiverBloodRequest

router = APIRouter(prefix="/requests", tags=["blood-requests"])


REQUEST_STATUS_MAP = {
    "pending": "pending",
    "approved": "accepted",
    "accepted": "accepted",
    "in_progress": "accepted",
    "completed": "completed",
    "fulfilled": "completed",
}


def _normalize_request_status(raw_status: str) -> Optional[str]:
    return REQUEST_STATUS_MAP.get((raw_status or "").strip().lower())


def _to_canonical_request_row(row: dict) -> dict:
    normalized = _normalize_request_status(row.get("status"))
    return {
        **row,
        "status": normalized or "pending",
    }


def _normalize_receiver_status(raw_status: str) -> str:
    status_map = {
        "pending": "pending",
        "accepted": "accepted",
        "approved": "accepted",
        "in_progress": "accepted",
        "fulfilled": "fulfilled",
        "completed": "fulfilled",
    }
    return status_map.get((raw_status or "").lower(), "pending")


def _status_progress_percent(normalized_status: str) -> int:
    progress_map = {
        "pending": 30,
        "accepted": 65,
        "fulfilled": 100,
    }
    return progress_map.get(normalized_status, 30)


def _inventory_status_from_units(units_available: int) -> str:
    if units_available <= 0:
        return "critical"
    if units_available <= 20:
        return "low"
    return "sufficient"


def _decrement_inventory(db: Client, hospital_id: str, blood_group: str, units_needed: int) -> None:
    inventory_response = (
        db.table("blood_inventory")
        .select("*")
        .eq("hospital_id", hospital_id)
        .eq("blood_group", blood_group)
        .limit(1)
        .execute()
    )
    if not inventory_response.data:
        raise HTTPException(
            status_code=http_status.HTTP_400_BAD_REQUEST,
            detail="No inventory found for selected blood group",
        )

    inventory_row = inventory_response.data[0]
    available_units = int(inventory_row.get("units_available") or 0)
    if available_units < units_needed:
        raise HTTPException(
            status_code=http_status.HTTP_400_BAD_REQUEST,
            detail="Not enough inventory units available",
        )

    updated_units = available_units - units_needed
    db.table("blood_inventory").update(
        {
            "units_available": updated_units,
            "status": _inventory_status_from_units(updated_units),
        }
    ).eq("id", inventory_row["id"]).execute()


@router.post("/receiver", response_model=BloodRequestResponse)
async def create_receiver_blood_request(
    request_data: ReceiverBloodRequest,
    current_user=Depends(get_current_user),
    db: Client = Depends(get_db),
):
    try:
        if current_user.get("role") != "receiver":
            raise HTTPException(
                status_code=http_status.HTTP_403_FORBIDDEN,
                detail="Receiver access required",
            )

        hospital_name_query = request_data.hospital_name.strip()
        hospital_response = (
            db.table("hospital_profiles")
            .select("id")
            .ilike("hospital_name", f"%{hospital_name_query}%")
            .limit(1)
            .execute()
        )

        if not hospital_response.data:
            raise HTTPException(
                status_code=http_status.HTTP_404_NOT_FOUND,
                detail="Hospital not found. Enter an existing hospital name.",
            )

        normalized_urgency = request_data.urgency.strip().lower()
        mapped_urgency = "emergency" if normalized_urgency == "critical" else "routine"

        response = db.table("blood_requests").insert(
            {
                "hospital_id": hospital_response.data[0]["id"],
                "blood_group": request_data.blood_group,
                "units_needed": request_data.units_required,
                "urgency": mapped_urgency,
                "patient_info": f"Receiver: {current_user.get('name')} ({current_user.get('email')})",
                "reason": "Receiver blood request",
                "status": "pending",
            }
        ).execute()

        if not response.data:
            raise HTTPException(
                status_code=http_status.HTTP_400_BAD_REQUEST,
                detail="Failed to create request",
            )

        return BloodRequestResponse(**response.data[0])

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=http_status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/receiver/mine")
async def get_receiver_requests(
    current_user=Depends(get_current_user),
    db: Client = Depends(get_db),
):
    try:
        if current_user.get("role") != "receiver":
            raise HTTPException(
                status_code=http_status.HTTP_403_FORBIDDEN,
                detail="Receiver access required",
            )

        receiver_email = (current_user.get("email") or "").strip()
        if not receiver_email:
            return []

        requests_response = (
            db.table("blood_requests")
            .select("*")
            .ilike("patient_info", f"%({receiver_email})%")
            .order("created_at", desc=True)
            .execute()
        )

        request_rows = requests_response.data or []
        hospital_ids = list({row.get("hospital_id") for row in request_rows if row.get("hospital_id")})

        hospitals_map = {}
        if hospital_ids:
            hospitals_response = (
                db.table("hospital_profiles")
                .select("id,hospital_name")
                .in_("id", hospital_ids)
                .execute()
            )
            hospitals_map = {
                item["id"]: item.get("hospital_name") or "Unknown Hospital"
                for item in (hospitals_response.data or [])
            }

        enriched = []
        for row in request_rows:
            normalized_status = _normalize_receiver_status(row.get("status"))
            units_requested = int(row.get("units_needed") or 0)
            units_received = units_requested if normalized_status == "fulfilled" else 0

            enriched.append(
                {
                    "id": row.get("id"),
                    "blood_group": row.get("blood_group"),
                    "units_requested": units_requested,
                    "units_received": units_received,
                    "hospital_name": hospitals_map.get(row.get("hospital_id"), "Unknown Hospital"),
                    "date": row.get("created_at"),
                    "status": normalized_status,
                    "progress_percent": _status_progress_percent(normalized_status),
                }
            )

        return enriched

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=http_status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.post("/", response_model=BloodRequestResponse)
async def create_blood_request(request_data: BloodRequest, db: Client = Depends(get_db)):
    try:
        response = db.table("blood_requests").insert(
            {
                "hospital_id": request_data.hospital_id,
                "blood_group": request_data.blood_group,
                "units_needed": request_data.units_needed,
                "urgency": request_data.urgency,
                "patient_info": request_data.patient_info,
                "reason": request_data.reason,
                "status": "pending",
            }
        ).execute()

        if not response.data:
            raise HTTPException(
                status_code=http_status.HTTP_400_BAD_REQUEST,
                detail="Failed to create request",
            )

        return BloodRequestResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=http_status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/", response_model=List[BloodRequestResponse])
async def list_blood_requests(
    status: Optional[str] = Query(default=None),
    db: Client = Depends(get_db),
):
    try:
        query = db.table("blood_requests").select("*")

        if status:
            normalized = _normalize_request_status(status)
            if not normalized:
                raise HTTPException(
                    status_code=http_status.HTTP_400_BAD_REQUEST,
                    detail="Invalid status. Use pending, accepted, or completed.",
                )
            query = query.eq("status", normalized)

        response = query.order("created_at", desc=True).execute()
        rows = response.data or []
        return [BloodRequestResponse(**_to_canonical_request_row(row)) for row in rows]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=http_status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/{request_id}", response_model=BloodRequestResponse)
async def get_blood_request(request_id: str, db: Client = Depends(get_db)):
    try:
        response = db.table("blood_requests").select("*").eq("id", request_id).execute()

        if not response.data:
            raise HTTPException(
                status_code=http_status.HTTP_404_NOT_FOUND,
                detail="Request not found",
            )

        return BloodRequestResponse(**_to_canonical_request_row(response.data[0]))

    except Exception as e:
        raise HTTPException(
            status_code=http_status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/hospital/{hospital_id}", response_model=List[BloodRequestResponse])
async def get_hospital_requests(hospital_id: str, db: Client = Depends(get_db)):
    try:
        response = (
            db.table("blood_requests")
            .select("*")
            .eq("hospital_id", hospital_id)
            .order("created_at", desc=True)
            .execute()
        )

        return [BloodRequestResponse(**_to_canonical_request_row(r)) for r in response.data]

    except Exception as e:
        raise HTTPException(
            status_code=http_status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.put("/{request_id}/status")
async def update_request_status(
    request_id: str,
    status: str = Body(..., embed=True),
    db: Client = Depends(get_db),
):
    try:
        normalized_target_status = _normalize_request_status(status)
        if not normalized_target_status:
            raise HTTPException(
                status_code=http_status.HTTP_400_BAD_REQUEST,
                detail="Invalid status. Use pending, accepted, or completed.",
            )

        current = (
            db.table("blood_requests")
            .select("*")
            .eq("id", request_id)
            .limit(1)
            .execute()
        )

        if not current.data:
            raise HTTPException(
                status_code=http_status.HTTP_404_NOT_FOUND,
                detail="Request not found",
            )

        current_row = current.data[0]
        current_normalized = _normalize_request_status(current_row.get("status")) or "pending"

        if current_normalized != "completed" and normalized_target_status == "completed":
            _decrement_inventory(
                db,
                current_row["hospital_id"],
                current_row["blood_group"],
                int(current_row.get("units_needed") or 0),
            )

        response = (
            db.table("blood_requests")
            .update({"status": normalized_target_status})
            .eq("id", request_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=http_status.HTTP_404_NOT_FOUND,
                detail="Request not found",
            )

        return BloodRequestResponse(**_to_canonical_request_row(response.data[0]))

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=http_status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.put("/{request_id}")
async def update_request_status_direct(
    request_id: str,
    status: str = Body(..., embed=True),
    db: Client = Depends(get_db),
):
    return await update_request_status(request_id=request_id, status=status, db=db)


@router.get("/status/pending")
async def get_pending_requests(db: Client = Depends(get_db)):
    try:
        response = (
            db.table("blood_requests")
            .select("*")
            .eq("status", "pending")
            .order("urgency", desc=True)
            .execute()
        )

        return [BloodRequestResponse(**r) for r in response.data]

    except Exception as e:
        raise HTTPException(
            status_code=http_status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )
