from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from app.schemas.schemas import (
    EmergencyAlert,
    EmergencyAlertResponse,
)
from app.core.database import get_db
from supabase import Client

router = APIRouter(prefix="/alerts", tags=["emergency-alerts"])


@router.post("/", response_model=EmergencyAlertResponse)
async def create_emergency_alert(
    alert_data: EmergencyAlert, db: Client = Depends(get_db)
):
    """Create emergency blood alert"""
    try:
        response = db.table("emergency_alerts").insert(
            {
                "hospital_id": alert_data.hospital_id,
                "blood_group": alert_data.blood_group,
                "units_needed": alert_data.units_needed,
                "priority_level": alert_data.priority_level,
                "message": alert_data.message,
                "status": "active",
            }
        ).execute()

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to create alert",
            )

        return EmergencyAlertResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/active", response_model=List[EmergencyAlertResponse])
async def get_active_alerts(db: Client = Depends(get_db)):
    """Get all active emergency alerts"""
    try:
        response = (
            db.table("emergency_alerts")
            .select("*")
            .eq("status", "active")
            .order("priority_level", desc=True)
            .execute()
        )

        return [EmergencyAlertResponse(**a) for a in response.data]

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/{alert_id}", response_model=EmergencyAlertResponse)
async def get_alert(alert_id: str, db: Client = Depends(get_db)):
    """Get alert details"""
    try:
        response = (
            db.table("emergency_alerts")
            .select("*")
            .eq("id", alert_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Alert not found",
            )

        return EmergencyAlertResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.put("/{alert_id}/status")
async def update_alert_status(
    alert_id: str, status: str, db: Client = Depends(get_db)
):
    """Update alert status"""
    try:
        response = (
            db.table("emergency_alerts")
            .update({"status": status})
            .eq("id", alert_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Alert not found",
            )

        return EmergencyAlertResponse(**response.data[0])

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/blood-group/{blood_group}")
async def get_alerts_by_blood_group(blood_group: str, db: Client = Depends(get_db)):
    """Get active alerts for specific blood group"""
    try:
        response = (
            db.table("emergency_alerts")
            .select("*")
            .eq("blood_group", blood_group)
            .eq("status", "active")
            .order("priority_level", desc=True)
            .execute()
        )

        return {"blood_group": blood_group, "alerts": response.data}

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )
