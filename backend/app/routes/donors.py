from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from app.schemas.schemas import (
    DonorProfile,
    DonorProfileResponse,
    BloodDonation,
    BloodDonationResponse,
)
from app.core.database import get_db
from supabase import Client

router = APIRouter(prefix="/donors", tags=["donors"])


@router.post("/profile", response_model=DonorProfileResponse)
async def create_donor_profile(
    donor_data: DonorProfile, db: Client = Depends(get_db)
):
    """Create donor profile"""
    try:
        response = db.table("donor_profiles").insert(
            {
                "user_id": donor_data.user_id,
                "blood_group": donor_data.blood_group,
                "age": donor_data.age,
                "is_eligible": donor_data.is_eligible,
                "health_conditions": donor_data.health_conditions,
                "verified": donor_data.verified,
            }
        ).execute()

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to create donor profile",
            )

        profile = response.data[0]
        return DonorProfileResponse(**profile)

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/profile/{user_id}", response_model=DonorProfileResponse)
async def get_donor_profile(user_id: str, db: Client = Depends(get_db)):
    """Get donor profile"""
    try:
        response = (
            db.table("donor_profiles")
            .select("*")
            .eq("user_id", user_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Donor profile not found",
            )

        return DonorProfileResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.post("/donation", response_model=BloodDonationResponse)
async def record_donation(
    donation_data: BloodDonation, db: Client = Depends(get_db)
):
    """Record blood donation"""
    try:
        response = db.table("blood_donations").insert(
            {
                "donor_id": donation_data.donor_id,
                "hospital_id": donation_data.hospital_id,
                "blood_group": donation_data.blood_group,
                "units_donated": donation_data.units_donated,
                "donation_date": donation_data.donation_date.isoformat(),
                "status": "completed",
            }
        ).execute()

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to record donation",
            )

        donation = response.data[0]
        return BloodDonationResponse(**donation)

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/donations/{donor_id}", response_model=List[BloodDonationResponse])
async def get_donor_donations(donor_id: str, db: Client = Depends(get_db)):
    """Get donor's donation history"""
    try:
        response = (
            db.table("blood_donations")
            .select("*")
            .eq("donor_id", donor_id)
            .order("donation_date", desc=True)
            .execute()
        )

        return [BloodDonationResponse(**d) for d in response.data]

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/eligible-by-blood-group/{blood_group}")
async def get_eligible_donors(blood_group: str, db: Client = Depends(get_db)):
    """Get eligible donors for a specific blood group"""
    try:
        response = (
            db.table("donor_profiles")
            .select("*")
            .eq("blood_group", blood_group)
            .eq("is_eligible", True)
            .eq("verified", True)
            .execute()
        )

        donor_rows = response.data or []
        user_ids = [d.get("user_id") for d in donor_rows if d.get("user_id")]
        users_map = {}

        if user_ids:
            users_response = (
                db.table("users")
                .select("id,name,email,phone,address")
                .in_("id", user_ids)
                .execute()
            )
            users_map = {u["id"]: u for u in (users_response.data or [])}

        enriched_donors = []
        for donor in donor_rows:
            user = users_map.get(donor.get("user_id"), {})
            enriched = {
                **donor,
                "name": user.get("name"),
                "email": user.get("email"),
                "phone": user.get("phone"),
                "address": user.get("address"),
            }
            enriched_donors.append(enriched)

        return {"blood_group": blood_group, "donors": enriched_donors}

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )
