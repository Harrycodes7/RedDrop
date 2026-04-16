from collections import defaultdict
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from supabase import Client

from app.core.database import get_db
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/reports", tags=["reports"])


def _month_range(year: int, month: int) -> tuple[datetime, datetime]:
    start = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    return start, end


def _year_range(year: int) -> tuple[datetime, datetime]:
    return datetime(year, 1, 1, tzinfo=timezone.utc), datetime(year + 1, 1, 1, tzinfo=timezone.utc)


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


def _month_label(index: int) -> str:
    return datetime(2000, index, 1).strftime("%b")


@router.get("")
async def get_reports(
    month: Optional[int] = Query(default=None, ge=1, le=12),
    year: Optional[int] = Query(default=None, ge=2000, le=2100),
    current_user=Depends(get_current_user),
    db: Client = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    selected_month = month or now.month
    selected_year = year or now.year

    month_start, month_end = _month_range(selected_year, selected_month)
    year_start, year_end = _year_range(selected_year)

    if current_user.get("role") == "admin":
        donations_response = (
            db.table("blood_donations")
            .select("id,blood_group,status,donation_date,units_donated")
            .gte("donation_date", month_start.isoformat())
            .lt("donation_date", month_end.isoformat())
            .execute()
        )
        donations = donations_response.data or []

        donor_users_response = (
            db.table("users")
            .select("id")
            .eq("role", "donor")
            .gte("created_at", month_start.isoformat())
            .lt("created_at", month_end.isoformat())
            .execute()
        )
        donor_users = donor_users_response.data or []

        requests_response = (
            db.table("blood_requests")
            .select("id,status,created_at")
            .gte("created_at", month_start.isoformat())
            .lt("created_at", month_end.isoformat())
            .execute()
        )
        requests_rows = requests_response.data or []

        blood_group_counts: dict[str, int] = defaultdict(int)
        completed_donations = 0
        for donation in donations:
            group = donation.get("blood_group") or "Unknown"
            blood_group_counts[group] += 1
            if (donation.get("status") or "").lower() == "completed":
                completed_donations += 1

        yearly_donations_response = (
            db.table("blood_donations")
            .select("donation_date")
            .gte("donation_date", year_start.isoformat())
            .lt("donation_date", year_end.isoformat())
            .execute()
        )
        monthly_counts: dict[int, int] = defaultdict(int)
        for donation in (yearly_donations_response.data or []):
            donation_date = donation.get("donation_date")
            if donation_date:
                dt = datetime.fromisoformat(donation_date.replace("Z", "+00:00"))
                monthly_counts[dt.month] += 1

        return {
            "role": "admin",
            "month": selected_month,
            "year": selected_year,
            "totalDonations": len(donations),
            "totalDonors": len(donor_users),
            "totalRequests": len(requests_rows),
            "completedDonations": completed_donations,
            "bloodGroupStats": [
                {"group": group, "count": count}
                for group, count in sorted(blood_group_counts.items())
            ],
            "monthlyTrend": [
                {"month": _month_label(month_index), "donations": monthly_counts.get(month_index, 0)}
                for month_index in range(1, 13)
            ],
        }

    if current_user.get("role") == "hospital":
        profile_response = (
            db.table("hospital_profiles")
            .select("id,hospital_name")
            .eq("user_id", current_user.get("id"))
            .limit(1)
            .execute()
        )
        if not profile_response.data:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hospital profile not found")

        hospital_profile = profile_response.data[0]
        hospital_id = hospital_profile["id"]

        donations_response = (
            db.table("blood_donations")
            .select("id,blood_group,status,donation_date,units_donated")
            .eq("hospital_id", hospital_id)
            .gte("donation_date", month_start.isoformat())
            .lt("donation_date", month_end.isoformat())
            .execute()
        )
        donations = donations_response.data or []

        events_response = (
            db.table("blood_events")
            .select("id,event_date")
            .eq("hospital_id", hospital_id)
            .gte("event_date", month_start.isoformat())
            .lt("event_date", month_end.isoformat())
            .execute()
        )
        events_rows = events_response.data or []

        event_ids = [row["id"] for row in events_rows]
        registrations_rows = []
        if event_ids:
            registrations_response = (
                db.table("blood_event_registrations")
                .select("id,created_at")
                .in_("event_id", event_ids)
                .gte("created_at", month_start.isoformat())
                .lt("created_at", month_end.isoformat())
                .execute()
            )
            registrations_rows = registrations_response.data or []

        requests_response = (
            db.table("blood_requests")
            .select("id,status,created_at")
            .eq("hospital_id", hospital_id)
            .gte("created_at", month_start.isoformat())
            .lt("created_at", month_end.isoformat())
            .execute()
        )
        requests_rows = requests_response.data or []

        pending_requests = 0
        completed_requests = 0
        for request_row in requests_rows:
            normalized = _normalize_request_status(request_row.get("status"))
            if normalized == "pending":
                pending_requests += 1
            if normalized == "completed":
                completed_requests += 1

        blood_group_counts: dict[str, int] = defaultdict(int)
        total_blood_collected = 0.0
        completed_donations = 0
        for donation in donations:
            group = donation.get("blood_group") or "Unknown"
            blood_group_counts[group] += 1
            total_blood_collected += float(donation.get("units_donated") or 0)
            if (donation.get("status") or "").lower() == "completed":
                completed_donations += 1

        yearly_hospital_donations_response = (
            db.table("blood_donations")
            .select("donation_date")
            .eq("hospital_id", hospital_id)
            .gte("donation_date", year_start.isoformat())
            .lt("donation_date", year_end.isoformat())
            .execute()
        )
        monthly_counts: dict[int, int] = defaultdict(int)
        for donation in (yearly_hospital_donations_response.data or []):
            donation_date = donation.get("donation_date")
            if donation_date:
                dt = datetime.fromisoformat(donation_date.replace("Z", "+00:00"))
                monthly_counts[dt.month] += 1

        return {
            "role": "hospital",
            "month": selected_month,
            "year": selected_year,
            "hospitalId": hospital_id,
            "hospitalName": hospital_profile.get("hospital_name") or "Hospital",
            "totalDonations": len(donations),
            "totalDonors": len(registrations_rows),
            "totalRequests": len(requests_rows),
            "completedDonations": completed_donations,
            "totalBloodCollected": round(total_blood_collected, 2),
            "totalEventsConducted": len(events_rows),
            "totalDonorsRegistered": len(registrations_rows),
            "pendingRequests": pending_requests,
            "completedRequests": completed_requests,
            "bloodGroupStats": [
                {"group": group, "count": count}
                for group, count in sorted(blood_group_counts.items())
            ],
            "monthlyTrend": [
                {"month": _month_label(month_index), "donations": monthly_counts.get(month_index, 0)}
                for month_index in range(1, 13)
            ],
        }

    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Reports access requires admin or hospital role")
