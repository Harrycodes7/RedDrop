from supabase import create_client, Client
from app.core.config import settings

# Initialize Supabase client
supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
service_role_client: Client = create_client(
    settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY
)


def get_db() -> Client:
    """Get Supabase client"""
    return supabase


def get_service_client() -> Client:
    """Get Supabase service role client for admin operations"""
    return service_role_client
