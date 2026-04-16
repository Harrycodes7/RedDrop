from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from app.schemas.schemas import (
    BloodInventory,
    BloodInventoryResponse,
)
from app.core.database import get_db
from supabase import Client

router = APIRouter(prefix="/inventory", tags=["blood-inventory"])


@router.post("/", response_model=BloodInventoryResponse)
async def create_inventory(
    inventory_data: BloodInventory, db: Client = Depends(get_db)
):
    """Create blood inventory entry"""
    try:
        response = db.table("blood_inventory").insert(
            {
                "hospital_id": inventory_data.hospital_id,
                "blood_group": inventory_data.blood_group,
                "units_available": inventory_data.units_available,
                "units_reserved": inventory_data.units_reserved,
                "expiry_date": inventory_data.expiry_date.isoformat(),
                "status": inventory_data.status,
            }
        ).execute()

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to create inventory",
            )

        return BloodInventoryResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/hospital/{hospital_id}", response_model=List[BloodInventoryResponse])
async def get_hospital_inventory(hospital_id: str, db: Client = Depends(get_db)):
    """Get blood inventory for hospital"""
    try:
        response = (
            db.table("blood_inventory")
            .select("*")
            .eq("hospital_id", hospital_id)
            .execute()
        )

        return [BloodInventoryResponse(**i) for i in response.data]

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/blood-group/{blood_group}")
async def find_available_blood(blood_group: str, db: Client = Depends(get_db)):
    """Find hospitals with available blood group"""
    try:
        response = (
            db.table("blood_inventory")
            .select("*")
            .eq("blood_group", blood_group)
            .gt("units_available", 0)
            .execute()
        )

        return {"blood_group": blood_group, "available": response.data}

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.put("/{inventory_id}")
async def update_inventory(
    inventory_id: str, update_data: dict, db: Client = Depends(get_db)
):
    """Update inventory"""
    try:
        response = (
            db.table("blood_inventory")
            .update(update_data)
            .eq("id", inventory_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory not found",
            )

        return BloodInventoryResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )
