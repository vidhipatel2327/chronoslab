"""Stateful, leakage-safe numeric preprocessing."""

import numpy as np
import pandas as pd
from sklearn.preprocessing import (
    MinMaxScaler,
    RobustScaler,
    StandardScaler,
)

from chronoslab.core.exceptions import PreprocessingError
from chronoslab.preprocessing.schemas import PreprocessingConfig


class NumericPreprocessor:
    """Fit preprocessing parameters using training data only."""

    def __init__(
        self,
        config: PreprocessingConfig | None = None,
    ) -> None:
        self.config = config or PreprocessingConfig()

        self.columns: list[str] = []
        self.fill_values: dict[str, float] = {}
        self.bounds: dict[str, tuple[float, float]] = {}

        self.scaler = None
        self.fitted = False

    def _numeric_frame(
        self,
        dataframe: pd.DataFrame,
    ) -> pd.DataFrame:
        """Convert selected columns to finite numeric values."""

        missing = set(self.columns) - set(dataframe.columns)

        if missing:
            raise PreprocessingError(f"Missing required columns: {sorted(missing)}")

        return (
            dataframe[self.columns]
            .apply(pd.to_numeric, errors="coerce")
            .replace([np.inf, -np.inf], np.nan)
            .astype(float)
        )

    def fit(
        self,
        dataframe: pd.DataFrame,
        columns: list[str] | None = None,
    ):
        """Learn parameters exclusively from training observations."""

        self.fitted = False

        self.columns = (
            list(columns)
            if columns is not None
            else list(dataframe.select_dtypes(include=[np.number]).columns)
        )

        if not self.columns:
            raise PreprocessingError("No numeric features selected.")

        if len(set(self.columns)) != len(self.columns):
            raise PreprocessingError("Feature columns must be unique.")

        values = self._numeric_frame(dataframe)

        if values.empty:
            raise PreprocessingError("Training dataset is empty.")

        self.fill_values = {}
        self.bounds = {}

        for column in self.columns:
            series = values[column].dropna()

            if series.empty:
                raise PreprocessingError(f"Column '{column}' contains no valid values.")

            strategy = self.config.missing_strategy

            if strategy == "mean":
                fill = float(series.mean())
            elif strategy == "zero":
                fill = 0.0
            else:
                fill = float(series.median())

            self.fill_values[column] = fill

            q1 = float(series.quantile(0.25))
            q3 = float(series.quantile(0.75))

            iqr = q3 - q1

            self.bounds[column] = (
                q1 - self.config.iqr_multiplier * iqr,
                q3 + self.config.iqr_multiplier * iqr,
            )

        cleaned = self._clean(values)

        scalers = {
            "standard": StandardScaler,
            "robust": RobustScaler,
            "minmax": MinMaxScaler,
        }

        scaler_class = scalers.get(self.config.scaling)

        self.scaler = scaler_class() if scaler_class else None

        if self.scaler is not None:
            self.scaler.fit(cleaned)

        self.fitted = True

        return self

    def _clean(
        self,
        values: pd.DataFrame,
    ) -> pd.DataFrame:
        """Apply learned imputation and clipping parameters."""

        cleaned = values.copy()

        for column in self.columns:
            series = cleaned[column]

            if self.config.missing_strategy == "forward_fill":
                series = series.ffill()

            series = series.fillna(self.fill_values[column])

            if self.config.clip_outliers:
                lower, upper = self.bounds[column]
                series = series.clip(lower, upper)

            cleaned[column] = series

        return cleaned

    def transform(
        self,
        dataframe: pd.DataFrame,
    ) -> pd.DataFrame:
        """Transform observations without relearning parameters."""

        if not self.fitted:
            raise PreprocessingError("Preprocessor must be fitted first.")

        values = self._numeric_frame(dataframe)
        indicators = values.isna().astype(int)

        cleaned = self._clean(values)

        if self.scaler is not None:
            cleaned = pd.DataFrame(
                self.scaler.transform(cleaned),
                index=cleaned.index,
                columns=self.columns,
            )

        if self.config.add_missing_indicators:
            for column in self.columns:
                name = f"{column}__missing"

                if name in cleaned.columns:
                    raise PreprocessingError(f"Indicator name collision: {name}")

                cleaned[name] = indicators[column]

        return cleaned

    def fit_transform(
        self,
        dataframe: pd.DataFrame,
        columns: list[str] | None = None,
    ) -> pd.DataFrame:
        """Fit and transform a training dataset."""

        return self.fit(dataframe, columns).transform(dataframe)
