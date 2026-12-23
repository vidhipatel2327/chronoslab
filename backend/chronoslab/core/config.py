"""Centralized ChronosLab application configuration."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    """Validated application settings."""

    model_config = SettingsConfigDict(
        env_prefix="CHRONOSLAB_",
        env_file=PROJECT_ROOT / ".env",
        extra="ignore",
    )

    app_name: str = "ChronosLab"
    app_version: str = "0.1.0"
    debug: bool = False

    host: str = "127.0.0.1"
    port: int = Field(default=8000, ge=1, le=65535)

    random_seed: int = 42

    max_upload_mb: int = Field(default=100, gt=0)
    max_dataset_rows: int = Field(default=1_000_000, gt=0)
    max_dataset_columns: int = Field(default=500, gt=0)

    minimum_training_rows: int = Field(default=30, gt=0)
    default_forecast_horizon: int = Field(default=30, gt=0)
    max_forecast_horizon: int = Field(default=1000, gt=0)

    data_dir: Path = PROJECT_ROOT / "data"
    artifacts_dir: Path = PROJECT_ROOT / "artifacts"
    models_dir: Path = PROJECT_ROOT / "models"
    reports_dir: Path = PROJECT_ROOT / "reports"
    logs_dir: Path = PROJECT_ROOT / "logs"

    database_url: str = f"sqlite:///{PROJECT_ROOT / 'artifacts' / 'chronoslab.db'}"

    supported_formats: tuple[str, ...] = (
        ".csv",
        ".tsv",
        ".xlsx",
        ".json",
        ".parquet",
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
