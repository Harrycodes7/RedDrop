from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging
from app.core.config import settings
from app.core.database import service_role_client
from app.core.security import get_password_hash
from app.routes import admin, auth, donors, events, hospitals, inventory, requests, alerts, reports

# Create app instance
app = FastAPI(
    title="RedDrop API",
    description="Blood donation coordination platform",
    version="1.0.0",
)


logger = logging.getLogger(__name__)


DEFAULT_ADMIN_EMAIL = "admin@reddrop.com"
DEFAULT_ADMIN_PASSWORD = "admin@123"


def ensure_default_admin_user() -> None:
    """Create or repair the default admin user for local development."""
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        logger.warning("Skipping default admin bootstrap: Supabase service role configuration is missing.")
        return

    try:
        admin_lookup = (
            service_role_client.table("users")
            .select("id,email,role")
            .eq("email", DEFAULT_ADMIN_EMAIL)
            .limit(1)
            .execute()
        )

        hashed_password = get_password_hash(DEFAULT_ADMIN_PASSWORD)

        if admin_lookup.data:
            service_role_client.table("users").update(
                {
                    "name": "Admin",
                    "phone": "0000000000",
                    "address": "RedDrop Headquarters",
                    "password_hash": hashed_password,
                    "role": "admin",
                    "is_active": True,
                }
            ).eq("email", DEFAULT_ADMIN_EMAIL).execute()
            return

        service_role_client.table("users").insert(
            {
                "email": DEFAULT_ADMIN_EMAIL,
                "name": "Admin",
                "phone": "0000000000",
                "address": "RedDrop Headquarters",
                "password_hash": hashed_password,
                "role": "admin",
                "is_active": True,
            }
        ).execute()
    except Exception as exc:
        logger.warning("Default admin bootstrap skipped: %s", exc)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """Initialize on startup"""
    ensure_default_admin_user()
    print("✓ RedDrop API started")
    print(f"✓ Environment: {settings.ENVIRONMENT}")
    print(f"✓ CORS enabled for: {settings.CORS_ORIGINS}")


@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    print("✓ RedDrop API shutdown")


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "RedDrop API",
        "environment": settings.ENVIRONMENT,
    }


# Include routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(donors.router, prefix="/api/v1")
app.include_router(hospitals.router, prefix="/api/v1")
app.include_router(inventory.router, prefix="/api/v1")
app.include_router(requests.router, prefix="/api/v1")
app.include_router(alerts.router, prefix="/api/v1")
app.include_router(events.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api")


@app.get("/api/v1/info")
async def api_info():
    """API information endpoint"""
    return {
        "name": "RedDrop API",
        "version": "1.0.0",
        "description": "Blood donation coordination platform",
        "endpoints": {
            "auth": "/api/v1/auth",
            "donors": "/api/v1/donors",
            "hospitals": "/api/v1/hospitals",
            "inventory": "/api/v1/inventory",
            "requests": "/api/v1/requests",
            "alerts": "/api/v1/alerts",
            "events": "/api/v1/events",
            "admin": "/api/v1/admin",
            "reports": "/api/v1/reports",
        },
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=settings.ENVIRONMENT == "development",
    )
