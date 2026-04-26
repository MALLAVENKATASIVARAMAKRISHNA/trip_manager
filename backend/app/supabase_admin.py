from functools import lru_cache

from fastapi import HTTPException
from supabase import Client, create_client

from .settings import settings


@lru_cache(maxsize=1)
def admin() -> Client:
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


def assert_trip_member(user_id: str, trip_id: str) -> None:
    res = (
        admin()
        .table("trip_members")
        .select("user_id")
        .eq("trip_id", trip_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=403, detail="not a trip member")


def download_pdf(storage_path: str) -> bytes:
    return admin().storage.from_(settings.supabase_storage_bucket).download(storage_path)
