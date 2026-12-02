from functools import lru_cache
from pathlib import Path
from typing import List, Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central app configuration loaded from environment variables / .env."""

    database_url: str = "sqlite:///./realestate.db"
    echo_sql: bool = False
    uploads_dir: str = str(Path(__file__).resolve().parent.parent / "uploads")
    cdn_base_url: Optional[str] = None

    cors_origins: List[str] = ["*"]
    cors_allow_credentials: bool = False

    app_name: str = "Urbanova Real Estate API"
    app_version: str = "2.0.0"

    # Optional Resend Email API (no SMS)
    resend_api_key: Optional[str] = None
    resend_from_email: str = "notifications@urbanova.ng"

    # Optional Firebase Cloud Messaging (FCM) service account JSON string or file path
    firebase_credentials_json: Optional[str] = None

    # Geocoding / Places provider: photon (default, free OSM) | google | mapbox | none
    geocode_provider: str = "photon"
    google_maps_api_key: Optional[str] = None
    mapbox_token: Optional[str] = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="REALESTATE_",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
