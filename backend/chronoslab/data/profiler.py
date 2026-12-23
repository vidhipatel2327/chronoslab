"""Comprehensive statistical dataset profiling engine."""

import math
from typing import Any

import numpy as np
import pandas as pd

from chronoslab.data.loader import DatasetLoader
from chronoslab.data.schemas import ColumnProfile, DatasetProfile
from chronoslab.data.timestamps import TimestampDetector


def safe_float(value: Any) -> float | None:
    """Convert a numeric value into a finite Python float."""

    try:
        result = float(value)
        return result if math.isfinite(result) else None
    except (TypeError, ValueError, OverflowError):
        return None


def safe_sample(value: Any) -> Any:
    """Convert dataset values into JSON-compatible objects."""

    if isinstance(value, np.generic):
        value = value.item()

    if isinstance(value, float) and not math.isfinite(value):
        return None

    if isinstance(value, (str, int, float, bool)) or value is None:
        return value

    return str(value)


class DatasetProfiler:
    """Generate statistical and structural dataset intelligence."""

    def __init__(self) -> None:
        self.loader = DatasetLoader()
        self.timestamp_detector = TimestampDetector()

    def profile_column(self, series: pd.Series) -> ColumnProfile:
        """Calculate descriptive statistics for one column."""

        total = len(series)
        missing = int(series.isna().sum())
        valid = series.dropna()

        is_numeric = bool(
            pd.api.types.is_numeric_dtype(series) and not pd.api.types.is_bool_dtype(series)
        )

        is_datetime = bool(pd.api.types.is_datetime64_any_dtype(series))

        profile = ColumnProfile(
            name=str(series.name),
            dtype=str(series.dtype),
            total_count=total,
            non_null_count=total - missing,
            missing_count=missing,
            missing_percentage=(missing / total * 100 if total else 0),
            unique_count=int(valid.nunique()),
            is_numeric=is_numeric,
            is_datetime=is_datetime,
            sample_values=[safe_sample(value) for value in valid.head(5)],
        )

        if is_numeric and not valid.empty:
            numeric = (
                pd.to_numeric(valid, errors="coerce").replace([np.inf, -np.inf], np.nan).dropna()
            )

            if not numeric.empty:
                profile.minimum = safe_float(numeric.min())
                profile.maximum = safe_float(numeric.max())
                profile.mean = safe_float(numeric.mean())
                profile.median = safe_float(numeric.median())

                profile.standard_deviation = safe_float(numeric.std())

                profile.variance = safe_float(numeric.var())
                profile.skewness = safe_float(numeric.skew())
                profile.kurtosis = safe_float(numeric.kurt())

                profile.quantile_25 = safe_float(numeric.quantile(0.25))

                profile.quantile_75 = safe_float(numeric.quantile(0.75))

        return profile

    def profile(
        self,
        dataframe: pd.DataFrame,
        dataset_name: str = "Untitled Dataset",
    ) -> DatasetProfile:
        """Generate a complete dataset profile."""

        df = self.loader.validate(dataframe)

        rows, columns = df.shape
        total_cells = rows * columns

        missing_cells = int(df.isna().sum().sum())
        duplicate_rows = int(df.duplicated().sum())

        missing_percentage = missing_cells / total_cells * 100

        column_profiles = [self.profile_column(df[column]) for column in df.columns]

        numeric_columns = [column.name for column in column_profiles if column.is_numeric]

        datetime_columns = [column.name for column in column_profiles if column.is_datetime]

        timestamp_column = self.timestamp_detector.detect(df)
        timestamp = None

        if timestamp_column is not None:
            timestamp = self.timestamp_detector.inspect(df, timestamp_column)

            if timestamp_column not in datetime_columns:
                datetime_columns.append(timestamp_column)

        categorical_columns = [
            column.name
            for column in column_profiles
            if column.name not in numeric_columns and column.name not in datetime_columns
        ]

        warnings: list[str] = []

        if missing_cells:
            warnings.append(f"Dataset contains {missing_cells:,} missing cells.")

        if duplicate_rows:
            warnings.append(f"Dataset contains {duplicate_rows:,} duplicate rows.")

        if timestamp is None:
            warnings.append("No timestamp column was detected.")
        else:
            if not timestamp.is_regular:
                warnings.append("Timestamp frequency is irregular or unknown.")

            if not timestamp.is_sorted:
                warnings.append("Timestamps are not chronologically sorted.")

            if timestamp.invalid_timestamps:
                warnings.append(f"{timestamp.invalid_timestamps} invalid timestamps.")

            if timestamp.duplicate_timestamps:
                warnings.append(f"{timestamp.duplicate_timestamps} duplicate timestamps.")

        for column in column_profiles:
            if column.missing_percentage > 30:
                warnings.append(f"Column '{column.name}' has over 30% missing values.")

            if column.unique_count == 1:
                warnings.append(f"Column '{column.name}' is constant.")

        missing_penalty = missing_percentage * 0.6
        duplicate_penalty = duplicate_rows / rows * 100 * 0.2

        temporal_penalty = 0.0

        if timestamp is None:
            temporal_penalty = 20.0
        else:
            temporal_penalty += timestamp.invalid_timestamps / rows * 100 * 0.1
            temporal_penalty += timestamp.duplicate_timestamps / rows * 100 * 0.1

            if not timestamp.is_regular:
                temporal_penalty += 5

            if not timestamp.is_sorted:
                temporal_penalty += 2

        quality_score = max(
            0.0,
            min(
                100.0,
                100 - missing_penalty - duplicate_penalty - temporal_penalty,
            ),
        )

        return DatasetProfile(
            dataset_name=dataset_name,
            row_count=rows,
            column_count=columns,
            memory_bytes=int(df.memory_usage(deep=True).sum()),
            duplicate_rows=duplicate_rows,
            missing_cells=missing_cells,
            missing_percentage=missing_percentage,
            numeric_columns=numeric_columns,
            categorical_columns=categorical_columns,
            datetime_columns=datetime_columns,
            columns=column_profiles,
            timestamp=timestamp,
            quality_score=round(quality_score, 2),
            warnings=warnings,
        )
