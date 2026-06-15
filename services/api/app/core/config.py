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

    # asyncpg pool sizing. A small floor keeps a couple of connections warm so a
    # burst of pings never pays first-connect latency; the ceiling caps DB load.
    db_pool_min_size: int = 2
    db_pool_max_size: int = 10

    # GPS ingest hot path. History rows are written off the request thread by a
    # single per-process worker that batches inserts; the request only enqueues.
    gps_history_queue_max: int = 10_000  # bounded — drops (never blocks) when full
    gps_history_batch_size: int = 100  # rows per INSERT / transaction
    gps_history_flush_interval_seconds: float = 0.5  # max wait to fill a batch
    gps_history_shutdown_timeout_seconds: float = 5.0  # graceful drain budget
    # Driver/route existence is validated through a short TTL cache so steady
    # pings from the same fleet do not re-query the roster every 5 s.
    gps_validation_cache_ttl_seconds: float = 30.0
    # WS-event enrichment (route code, truck number) is refreshed at most this
    # often; the roster changes far more slowly than the ping cadence.
    gps_fleet_context_ttl_seconds: float = 10.0
    # Opt-in per-stage timing logs for the ingest path (off in production).
    gps_timing_enabled: bool = False

    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://localhost:19006"]
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
