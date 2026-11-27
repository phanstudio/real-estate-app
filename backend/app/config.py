from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central app configuration, loaded from environment variables / .env.

    All settings can be overridden with an env var prefixed ROSTER_, e.g.
    ROSTER_DATABASE_URL, ROSTER_ECHO_SQL, ROSTER_CORS_ORIGINS.
    """

    database_url: str = "sqlite:///./roster.db"
    echo_sql: bool = False

    cors_origins: List[str] = ["*"]
    cors_allow_credentials: bool = False

    app_name: str = "Roster API"
    app_version: str = "1.0.0"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="ROSTER_",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Cached settings accessor - reads the environment once per process."""
    return Settings()
