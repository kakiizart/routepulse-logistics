"""Runtime configuration loaded from environment variables."""

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "routepulse-api"
    environment: str = Field(default="local", description="local | dev | staging | prod")
    log_level: str = "INFO"

    api_v1_prefix: str = "/api/v1"

    database_url: str = Field(
        default="postgresql://routepulse:routepulse@localhost:5432/routepulse",
        description="SQLAlchemy / asyncpg DSN.",
    )
    redis_url: str = Field(default="redis://localhost:6379/0")
    # Seconds to wait for Postgres/Redis on startup before falling back to fixtures.
    connect_timeout_seconds: float = 2.0
    # Set false to skip connecting entirely (unit tests pin these to false so
    # endpoint assertions always run against fixtures).
    database_enabled: bool = True
    redis_enabled: bool = True

    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://localhost:19006"]
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
