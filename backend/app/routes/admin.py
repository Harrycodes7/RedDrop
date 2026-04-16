from collections import defaultdict
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.core.database import get_db

router = APIRouter(prefix="/admin", tags=["admin"])


def _normalize_request_status(raw_status: str) -> str:
    status_map = {
        "pending": "pending",
        "approved": "accepted",
        "accepted": "accepted",
        "in_progress": "accepted",
        "fulfilled": "completed",
        "completed": "completed",
    }
    return status_map.get((raw_status or "").lower(), "pending")


def _safe_rows(response) -> list:
    return response.data if response and response.data else []


def _extract_location(address: str) -> tuple[str, str, str]:
    if not address:
        return ("Unknown", "Unknown", "Unknown")

    parts = [part.strip() for part in address.split(",") if part.strip()]
    if len(parts) >= 3:
        return (parts[-3], parts[-2], parts[-1])
    if len(parts) == 2:
        return (parts[0], parts[1], "Unknown")
    return (parts[0], "Unknown", "Unknown")


@router.get("/overview")
async def get_admin_overview(db: Client = Depends(get_db)):
    """Return consolidated dashboard data for admin analytics."""
    try:
        users = _safe_rows(
            db.table("users")
            .select("id,email,name,phone,address,role,is_active,created_at")
            .execute()
        )
        donor_profiles = _safe_rows(db.table("donor_profiles").select("*").execute())
        hospital_profiles = _safe_rows(db.table("hospital_profiles").select("*").execute())
        donations = _safe_rows(
            db.table("blood_donations")
            .select("id,donor_id,blood_group,units_donated,donation_date,created_at")
            .execute()
        )
        blood_events = _safe_rows(db.table("blood_events").select("id,title,hospital_id").execute())
        event_registrations = _safe_rows(
            db.table("blood_event_registrations")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )
        blood_requests = _safe_rows(
            db.table("blood_requests")
            .select("id,hospital_id,blood_group,units_needed,status,created_at")
            .execute()
        )
        inventory_rows = _safe_rows(
            db.table("blood_inventory")
            .select("id,hospital_id,blood_group,units_available,updated_at")
            .execute()
        )

        users_by_id = {user["id"]: user for user in users}
        hospital_profile_by_id = {hospital["id"]: hospital for hospital in hospital_profiles}
        event_by_id = {event["id"]: event for event in blood_events}

        donation_count_by_donor: dict[str, int] = defaultdict(int)
        last_donation_by_donor: dict[str, str] = {}
        monthly_donations: dict[str, int] = defaultdict(int)

        for donation in donations:
            donor_id = donation.get("donor_id")
            if donor_id:
                donation_count_by_donor[donor_id] += 1

            donation_date = donation.get("donation_date") or donation.get("created_at")
            if donor_id and donation_date:
                current = last_donation_by_donor.get(donor_id)
                if current is None or donation_date > current:
                    last_donation_by_donor[donor_id] = donation_date

            if donation_date:
                month_key = datetime.fromisoformat(donation_date.replace("Z", "+00:00")).strftime("%b")
                monthly_donations[month_key] += 1

        request_count_by_hospital: dict[str, int] = defaultdict(int)
        pending_request_count_by_hospital: dict[str, int] = defaultdict(int)
        monthly_requests: dict[str, int] = defaultdict(int)
        normalized_requests = []

        for request in blood_requests:
            normalized_status = _normalize_request_status(request.get("status"))
            normalized_requests.append({**request, "status": normalized_status})

            hospital_id = request.get("hospital_id")
            if hospital_id:
                request_count_by_hospital[hospital_id] += 1
                if normalized_status == "pending":
                    pending_request_count_by_hospital[hospital_id] += 1

            created_at = request.get("created_at")
            if created_at:
                month_key = datetime.fromisoformat(created_at.replace("Z", "+00:00")).strftime("%b")
                monthly_requests[month_key] += 1

        donors = []
        blood_group_distribution: dict[str, int] = defaultdict(int)

        for profile in donor_profiles:
            user = users_by_id.get(profile.get("user_id"), {})
            donor_id = profile.get("id")
            blood_group = profile.get("blood_group") or "Unknown"
            blood_group_distribution[blood_group] += 1

            donors.append(
                {
                    "id": donor_id,
                    "name": user.get("name", "Unknown"),
                    "email": user.get("email", "Unknown"),
                    "bloodGroup": blood_group,
                    "phone": user.get("phone", "Unknown"),
                    "totalDonations": donation_count_by_donor.get(donor_id, 0),
                    "lastDonation": last_donation_by_donor.get(donor_id, "N/A"),
                    "status": "active"
                    if user.get("is_active", True) and profile.get("is_eligible", True)
                    else "inactive",
                }
            )

        hospitals = []
        for profile in hospital_profiles:
            user = users_by_id.get(profile.get("user_id"), {})
            hospital_id = profile.get("id")
            status_value = "verified" if profile.get("verified") else "pending"
            if not user.get("is_active", True):
                status_value = "suspended"

            hospitals.append(
                {
                    "id": hospital_id,
                    "name": profile.get("hospital_name", user.get("name", "Unknown")),
                    "email": user.get("email", "Unknown"),
                    "phone": user.get("phone", "Unknown"),
                    "licenseId": profile.get("license_id", "N/A"),
                    "totalRequests": request_count_by_hospital.get(hospital_id, 0),
                    "pendingRequests": pending_request_count_by_hospital.get(hospital_id, 0),
                    "status": status_value,
                }
            )

        inventory_by_hospital: dict[str, dict] = {}
        for row in inventory_rows:
            hospital_id = row.get("hospital_id")
            profile = hospital_profile_by_id.get(hospital_id, {})
            user = users_by_id.get(profile.get("user_id"), {})
            if not hospital_id:
                continue

            if hospital_id not in inventory_by_hospital:
                city, state_name, country = _extract_location(user.get("address", ""))
                inventory_by_hospital[hospital_id] = {
                    "id": hospital_id,
                    "hospitalName": profile.get("hospital_name", user.get("name", "Unknown")),
                    "city": city,
                    "state": state_name,
                    "country": country,
                    "bloodGroups": {
                        "A+": 0,
                        "A-": 0,
                        "B+": 0,
                        "B-": 0,
                        "AB+": 0,
                        "AB-": 0,
                        "O+": 0,
                        "O-": 0,
                    },
                    "lastUpdated": row.get("updated_at"),
                }

            group = row.get("blood_group")
            if group in inventory_by_hospital[hospital_id]["bloodGroups"]:
                inventory_by_hospital[hospital_id]["bloodGroups"][group] = row.get("units_available", 0)

            latest = inventory_by_hospital[hospital_id]["lastUpdated"]
            current = row.get("updated_at")
            if current and (latest is None or current > latest):
                inventory_by_hospital[hospital_id]["lastUpdated"] = current

        all_months = sorted(set(monthly_donations.keys()) | set(monthly_requests.keys()), key=lambda m: datetime.strptime(m, "%b"))
        activity = [
            {
                "month": month,
                "donations": monthly_donations.get(month, 0),
                "requests": monthly_requests.get(month, 0),
            }
            for month in all_months[-6:]
        ]

        blood_group_data = [
            {"group": group, "count": count}
            for group, count in sorted(blood_group_distribution.items())
        ]

        admin_event_registrations = []
        for registration in event_registrations:
            event = event_by_id.get(registration.get("event_id"), {})
            hospital = hospital_profile_by_id.get(event.get("hospital_id"), {})
            admin_event_registrations.append(
                {
                    "id": registration.get("id"),
                    "eventId": registration.get("event_id"),
                    "eventTitle": event.get("title", "Unknown Event"),
                    "hospitalId": event.get("hospital_id"),
                    "hospitalName": hospital.get("hospital_name", "Unknown Hospital"),
                    "userId": registration.get("user_id"),
                    "userName": registration.get("user_name"),
                    "userEmail": registration.get("user_email"),
                    "userPhone": registration.get("user_phone"),
                    "userAddress": registration.get("user_address"),
                    "userRole": registration.get("user_role"),
                    "bloodGroup": registration.get("blood_group"),
                    "donated": registration.get("donated", False),
                    "donatedUnits": registration.get("donated_units", 0),
                    "donationMarkedAt": registration.get("donation_marked_at"),
                    "createdAt": registration.get("created_at"),
                }
            )

        admin_blood_requests = []
        for request in sorted(
            normalized_requests,
            key=lambda item: item.get("created_at") or "",
            reverse=True,
        ):
            hospital = hospital_profile_by_id.get(request.get("hospital_id"), {})
            admin_blood_requests.append(
                {
                    "id": request.get("id"),
                    "hospitalId": request.get("hospital_id"),
                    "hospitalName": hospital.get("hospital_name", "Unknown Hospital"),
                    "bloodGroup": request.get("blood_group"),
                    "unitsNeeded": request.get("units_needed"),
                    "status": request.get("status"),
                    "createdAt": request.get("created_at"),
                }
            )

        stats = {
            "totalDonors": len(donors),
            "activeDonors": len([d for d in donors if d["status"] == "active"]),
            "totalHospitals": len(hospitals),
            "verifiedHospitals": len([h for h in hospitals if h["status"] == "verified"]),
            "totalDonations": len(donations),
            "pendingRequests": len([r for r in normalized_requests if r.get("status") == "pending"]),
            "completedRequests": len([r for r in normalized_requests if r.get("status") == "completed"]),
        }

        return {
            "stats": stats,
            "donors": donors,
            "hospitals": hospitals,
            "inventory": list(inventory_by_hospital.values()),
            "activity": activity,
            "bloodGroups": blood_group_data,
            "eventRegistrations": admin_event_registrations,
            "bloodRequests": admin_blood_requests,
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )
