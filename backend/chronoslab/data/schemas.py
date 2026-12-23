"""Validated schemas for dataset metadata and profiling."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class ColumnProfile(BaseModel):
    """Statistical and structural information about a column."""

    name: str
    dtype: str

    total_count: int = Field(ge=0)
    non_null_count: int = Field(ge=0)
    missing_count: int = Field(ge=0)
    missing_percentage: float = Field(ge=0, le=100)
    unique_count: int = Field(ge=0)

    is_numeric: bool = False
    is_datetime: bool = False

    minimum: float | None = None
    maximum: float | None = None
    mean: float | None = None
    median: float | None = None
    standard_deviation: float | None = None
    variance: float | None = None
    skewness: float | None = None
    kurtosis: float | None = None

    quantile_25: float | None = None
    quantile_75: float | None = None

    sample_values: list[Any] = Field(default_factory=list)


class TimestampProfile(BaseModel):
    """Time-series characteristics."""

    column: str
    start_date: datetime | None = None
    end_date: datetime | None = None
    inferred_frequency: str | None = None

    is_regular: bool = False
    is_sorted: bool = False

    duplicate_timestamps: int = Field(default=0, ge=0)
    invalid_timestamps: int = Field(default=0, ge=0)


class DatasetProfile(BaseModel):
    """Comprehensive dataset profile."""

    dataset_name: str

    row_count: int = Field(ge=0)
    column_count: int = Field(ge=0)
    memory_bytes: int = Field(ge=0)

    duplicate_rows: int = Field(ge=0)
    missing_cells: int = Field(ge=0)
    missing_percentage: float = Field(ge=0, le=100)

    numeric_columns: list[str] = Field(default_factory=list)
    categorical_columns: list[str] = Field(default_factory=list)
    datetime_columns: list[str] = Field(default_factory=list)

    columns: list[ColumnProfile] = Field(default_factory=list)

    timestamp: TimestampProfile | None = None

    quality_score: float = Field(ge=0, le=100)
    warnings: list[str] = Field(default_factory=list)
