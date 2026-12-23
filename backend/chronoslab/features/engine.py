"""Causal time-series feature engineering."""

import numpy as np
import pandas as pd

from chronoslab.core.exceptions import FeatureEngineeringError
from chronoslab.features.schemas import FeatureConfig


class FeatureEngineer:
    """Generate historical and calendar-based predictive features."""

    def __init__(
        self,
        config: FeatureConfig | None = None,
    ) -> None:
        self.config = config or FeatureConfig()

    def transform(
        self,
        dataframe: pd.DataFrame,
        target: str,
    ) -> pd.DataFrame:
        """Generate features using only available historical values."""

        if target not in dataframe.columns:
            raise FeatureEngineeringError(f"Target column not found: {target}")

        if not dataframe.index.is_monotonic_increasing:
            raise FeatureEngineeringError("Observations must be sorted.")

        if dataframe.index.has_duplicates:
            raise FeatureEngineeringError("Observation index must be unique.")

        if isinstance(dataframe.index, pd.DatetimeIndex):
            if len(dataframe) >= 3:
                with pd.option_context("future.infer_freq_returns_offset", True):
                    frequency = pd.infer_freq(dataframe.index)

                if frequency is None:
                    raise FeatureEngineeringError("Time-series intervals must be regular.")

        series = pd.to_numeric(
            dataframe[target],
            errors="coerce",
        ).replace([np.inf, -np.inf], np.nan)

        historical = series.shift(1)

        features = {}

        for lag in self.config.lags:
            features[f"{target}_lag_{lag}"] = series.shift(lag)

        for window in self.config.rolling_windows:
            rolling = historical.rolling(
                window=window,
                min_periods=window,
            )

            prefix = f"{target}_rolling_{window}"

            features[f"{prefix}_mean"] = rolling.mean()
            features[f"{prefix}_std"] = rolling.std(ddof=0)
            features[f"{prefix}_min"] = rolling.min()
            features[f"{prefix}_max"] = rolling.max()
            features[f"{prefix}_median"] = rolling.median()

        for span in self.config.exponential_spans:
            features[f"{target}_ewm_{span}"] = historical.ewm(
                span=span,
                adjust=False,
            ).mean()

        features[f"{target}_difference_1"] = series.shift(1) - series.shift(2)

        previous = series.shift(2).replace(0, np.nan)

        features[f"{target}_change_rate"] = (series.shift(1) - previous) / previous

        if isinstance(dataframe.index, pd.DatetimeIndex):
            index = dataframe.index

            if self.config.calendar_features:
                features["calendar_hour"] = index.hour
                features["calendar_weekday"] = index.day_of_week
                features["calendar_month"] = index.month
                features["calendar_day"] = index.day
                features["calendar_quarter"] = index.quarter
                features["calendar_dayofyear"] = index.day_of_year
                features["calendar_weekend"] = (index.day_of_week >= 5).astype(int)

            if self.config.cyclical_encoding:
                cycles = {
                    "hour": (index.hour, 24),
                    "weekday": (index.day_of_week, 7),
                    "month": (index.month - 1, 12),
                }

                for name, (values, period) in cycles.items():
                    angle = 2 * np.pi * values / period

                    features[f"cycle_{name}_sin"] = np.sin(angle)
                    features[f"cycle_{name}_cos"] = np.cos(angle)

        result = pd.DataFrame(
            features,
            index=dataframe.index,
        )

        return result.replace([np.inf, -np.inf], np.nan)
