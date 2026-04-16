from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from app.schemas.schemas import (
    HospitalProfile,
    HospitalProfileResponse,
)
from app.core.database import get_db
from supabase import Client

router = APIRouter(prefix="/hospitals", tags=["hospitals"])


@router.post("/profile", response_model=HospitalProfileResponse)
async def create_hospital_profile(
    hospital_data: HospitalProfile, db: Client = Depends(get_db)
):
    """Create hospital profile"""
    try:
        response = db.table("hospital_profiles").insert(
            {
                "user_id": hospital_data.user_id,
                "hospital_name": hospital_data.hospital_name,
                "license_id": hospital_data.license_id,
                "bed_count": hospital_data.bed_count,
                "verified": hospital_data.verified,
                "emergency_contact": hospital_data.emergency_contact,
            }
        ).execute()

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to create hospital profile",
            )

        profile = response.data[0]
        return HospitalProfileResponse(**profile)

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/profile/{user_id}", response_model=HospitalProfileResponse)
async def get_hospital_profile(user_id: str, db: Client = Depends(get_db)):
    """Get hospital profile"""
    try:
        response = (
            db.table("hospital_profiles")
            .select("*")
            .eq("user_id", user_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Hospital profile not found",
            )

        return HospitalProfileResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/", response_model=List[HospitalProfileResponse])
async def list_hospitals(db: Client = Depends(get_db)):
    """List all verified hospitals"""
    try:
        response = (
            db.table("hospital_profiles")
            .select("*")
            .eq("verified", True)
            .execute()
        )

        return [HospitalProfileResponse(**h) for h in response.data]

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.put("/profile/{hospital_id}")
async def update_hospital_profile(
    hospital_id: str, update_data: dict, db: Client = Depends(get_db)
):
    """Update hospital profile"""
    try:
        response = (
            db.table("hospital_profiles")
            .update(update_data)
            .eq("id", hospital_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Hospital profile not found",
            )

        return HospitalProfileResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )
