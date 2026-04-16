from fastapi import APIRouter, HTTPException, status, Depends
from datetime import timedelta
from app.schemas.schemas import (
    UserCreate,
    UserLogin,
    ForgotPasswordRequest,
    UserUpdate,
    UserResponse,
    TokenResponse,
)
from app.core.security import (
    get_password_hash,
    verify_password,
    create_access_token,
)
from app.core.database import get_db
from supabase import Client

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse)
async def register(user_data: UserCreate, db: Client = Depends(get_db)):
    """Register a new user"""
    try:
        # Check if user already exists
        existing = db.table("users").select("id").eq("email", user_data.email).execute()
        if existing.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

        # Hash password
        hashed_password = get_password_hash(user_data.password)

        # Create user
        response = db.table("users").insert(
            {
                "email": user_data.email,
                "name": user_data.name,
                "phone": user_data.phone,
                "address": user_data.address,
                "password_hash": hashed_password,
                "role": user_data.role,
            }
        ).execute()

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to create user",
            )

        user = response.data[0]
        return UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            phone=user["phone"],
            address=user["address"],
            role=user["role"],
            created_at=user["created_at"],
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db: Client = Depends(get_db)):
    """Login user"""
    try:
        # Get user by email
        response = db.table("users").select("*").eq("email", credentials.email).execute()

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        user = response.data[0]

        # Verify password
        if not verify_password(credentials.password, user["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        # Create JWT token
        access_token_expires = timedelta(minutes=30)
        access_token = create_access_token(
            data={"sub": user["id"], "email": user["email"]},
            expires_delta=access_token_expires,
        )

        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse(
                id=user["id"],
                email=user["email"],
                name=user["name"],
                phone=user["phone"],
                address=user["address"],
                role=user["role"],
                created_at=user["created_at"],
            ),
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.post("/logout")
async def logout():
    """Logout user (token invalidation handled on client)"""
    return {"message": "Logged out successfully"}


@router.post("/forgot-password")
async def forgot_password(payload: ForgotPasswordRequest, db: Client = Depends(get_db)):
    """Reset password by email (development-friendly flow)."""
    try:
        existing = db.table("users").select("id").eq("email", payload.email).execute()
        if not existing.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No account found with this email",
            )

        hashed_password = get_password_hash(payload.new_password)

        updated = (
            db.table("users")
            .update({"password_hash": hashed_password})
            .eq("email", payload.email)
            .execute()
        )

        if not updated.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to reset password",
            )

        return {"message": "Password reset successful"}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.put("/user/{user_id}", response_model=UserResponse)
async def update_user_profile(
    user_id: str, payload: UserUpdate, db: Client = Depends(get_db)
):
    """Update user profile details"""
    try:
        update_data = payload.model_dump(exclude_none=True)
        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No update fields provided",
            )

        response = (
            db.table("users").update(update_data).eq("id", user_id).execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        user = response.data[0]
        return UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            phone=user["phone"],
            address=user["address"],
            role=user["role"],
            created_at=user["created_at"],
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "RedDrop API"}
