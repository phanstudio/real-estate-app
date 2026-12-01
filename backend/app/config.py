from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central app configuration loaded from environment variables / .env."""

    database_url: str = "sqlite:///./realestate.db"
    echo_sql: bool = False
    uploads_dir: str = str(Path(__file__).resolve().parent.parent / "uploads")

    cors_origins: List[str] = ["*"]
    cors_allow_credentials: bool = False

    app_name: str = "Urbanova Real Estate API"
    app_version: str = "2.0.0"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="REALESTATE_",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
