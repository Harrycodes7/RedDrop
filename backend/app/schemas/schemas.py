from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, EmailStr


class UserBase(BaseModel):
    """Base user schema"""
    email: EmailStr
    name: str
    phone: str
    address: str


class UserCreate(UserBase):
    """User creation schema"""
    password: str
    role: str  # 'donor', 'hospital', 'receiver', 'admin'


class UserLogin(BaseModel):
    """User login schema"""
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    """Forgot password reset payload"""
    email: EmailStr
    new_password: str


class UserResponse(UserBase):
    """User response schema"""
    id: str
    role: str
    created_at: datetime

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    """User update schema"""
    name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    email: Optional[EmailStr] = None


class DonorProfile(BaseModel):
    """Donor profile schema"""
    user_id: str
    blood_group: str  # 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'
    age: int
    last_donation_date: Optional[datetime] = None
    total_donations: int = 0
    is_eligible: bool = True
    health_conditions: Optional[str] = None
    verified: bool = False


class DonorProfileResponse(DonorProfile):
    """Donor profile response"""
    id: str
    created_at: datetime


class HospitalProfile(BaseModel):
    """Hospital profile schema"""
    user_id: str
    hospital_name: str
    license_id: str
    bed_count: int
    verified: bool = False
    emergency_contact: str


class HospitalProfileResponse(HospitalProfile):
    """Hospital profile response"""
    id: str
    created_at: datetime


class BloodInventory(BaseModel):
    """Blood inventory schema"""
    hospital_id: str
    blood_group: str
    units_available: int
    units_reserved: int = 0
    expiry_date: datetime
    status: str  # 'sufficient', 'low', 'critical'


class BloodInventoryResponse(BloodInventory):
    """Blood inventory response"""
    id: str
    updated_at: datetime


class BloodRequest(BaseModel):
    """Blood request schema"""
    hospital_id: str
    blood_group: str
    units_needed: int
    urgency: str  # 'low', 'medium', 'high', 'critical'
    patient_info: str
    reason: str


class ReceiverBloodRequest(BaseModel):
    """Receiver blood request schema"""
    blood_group: str
    units_required: int
    hospital_name: str
    urgency: str  # 'critical' | 'normal'


class BloodRequestResponse(BloodRequest):
    """Blood request response"""
    id: str
    status: str  # 'pending', 'approved', 'in_progress', 'completed', 'cancelled'
    created_at: datetime
    updated_at: datetime


class BloodDonation(BaseModel):
    """Blood donation record schema"""
    donor_id: str
    hospital_id: str
    blood_group: str
    units_donated: int
    donation_date: datetime


class BloodDonationResponse(BloodDonation):
    """Blood donation response"""
    id: str
    status: str  # 'completed', 'pending_screening'
    created_at: datetime


class EmergencyAlert(BaseModel):
    """Emergency alert schema"""
    hospital_id: str
    blood_group: str
    units_needed: int
    priority_level: int  # 1-5, 5 being highest
    message: str


class EmergencyAlertResponse(EmergencyAlert):
    """Emergency alert response"""
    id: str
    status: str  # 'active', 'fulfilled', 'cancelled'
    nearest_donors: Optional[List[str]] = None
    created_at: datetime


class BloodEvent(BaseModel):
    """Blood donation event schema"""
    hospital_id: str
    title: str
    event_date: datetime
    location: str
    description: str
    expected_donors: int


class BloodEventResponse(BloodEvent):
    """Blood donation event response"""
    id: str
    registered_donors: int
    status: str
    created_at: datetime
    updated_at: datetime


class BloodEventRegistrationResponse(BaseModel):
    """Blood event registration response"""
    id: str
    event_id: str
    event_title: str
    hospital_id: str
    user_id: str
    user_name: str
    user_email: str
    user_phone: str
    user_address: str
    user_role: str
    blood_group: Optional[str] = None
    donated: bool = False
    donated_units: float = 0
    donation_marked_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class BloodEventUpdate(BaseModel):
    """Blood donation event update schema"""
    title: Optional[str] = None
    event_date: Optional[datetime] = None
    location: Optional[str] = None
    description: Optional[str] = None
    expected_donors: Optional[int] = None
    registered_donors: Optional[int] = None
    status: Optional[str] = None


class TokenResponse(BaseModel):
    """Token response"""
    access_token: str
    token_type: str
    user: UserResponse
