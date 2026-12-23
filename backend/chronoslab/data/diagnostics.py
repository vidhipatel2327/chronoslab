"""Advanced time-series statistical diagnostics."""

from typing import Any

import numpy as np
import pandas as pd
from statsmodels.tsa.seasonal import STL
from statsmodels.tsa.stattools import acf, adfuller, pacf

from chronoslab.core.exceptions import DataValidationError
from chronoslab.data.profiler import safe_float


class TimeSeriesDiagnostics:
    """Analyze temporal behavior and statistical properties."""

    def prepare(
        self,
        series: pd.Series,
        minimum: int = 30,
    ) -> pd.Series:
        """Validate a regularly spaced numeric series."""

        values = pd.to_numeric(series, errors="coerce").replace([np.inf, -np.inf], np.nan)

        if values.isna().any():
            raise DataValidationError("Resolve missing or non-finite values before diagnostics.")

        if len(values) < minimum:
            raise DataValidationError(f"At least {minimum} observations are required.")

        if values.nunique() < 2:
            raise DataValidationError("A constant series cannot be analyzed.")

        if isinstance(values.index, pd.DatetimeIndex):
            if not values.index.is_monotonic_increasing:
                raise DataValidationError("Time-series observations must be sorted.")

            if values.index.has_duplicates:
                raise DataValidationError("Time-series timestamps must be unique.")

            with pd.option_context("future.infer_freq_returns_offset", True):
                frequency = pd.infer_freq(values.index)

            if frequency is None:
                raise DataValidationError("Time-series intervals must be regular.")

        return values.astype(float)

    def stationarity(
        self,
        series: pd.Series,
    ) -> dict[str, Any]:
        """Perform the Augmented Dickey-Fuller test."""

        values = self.prepare(series)

        result = adfuller(
            values.to_numpy(),
            autolag="AIC",
            result_object=False,
        )

        statistic, p_value, lags, observations, critical, _ = result

        return {
            "test": "Augmented Dickey-Fuller",
            "statistic": safe_float(statistic),
            "p_value": safe_float(p_value),
            "lags_used": int(lags),
            "observations": int(observations),
            "critical_values": {key: float(value) for key, value in critical.items()},
            "reject_unit_root": bool(p_value < 0.05),
            "significance_level": 0.05,
        }

    def autocorrelation(
        self,
        series: pd.Series,
        lags: int = 40,
    ) -> dict[str, Any]:
        """Calculate ACF and PACF coefficients."""

        values = self.prepare(series)

        if lags < 1:
            raise DataValidationError("Lags must be positive.")

        effective_lags = min(lags, len(values) // 2 - 1)

        acf_values = acf(
            values,
            nlags=effective_lags,
            fft=True,
        )

        pacf_values = pacf(
            values,
            nlags=effective_lags,
            method="ywm",
        )

        return {
            "lags": list(range(effective_lags + 1)),
            "acf": acf_values.tolist(),
            "pacf": pacf_values.tolist(),
            "approximate_confidence_limit": float(1.96 / np.sqrt(len(values))),
        }

    def decompose(
        self,
        series: pd.Series,
        period: int,
    ) -> dict[str, Any]:
        """Perform robust STL seasonal decomposition."""

        if period < 2:
            raise DataValidationError("Seasonal period must be at least two.")

        values = self.prepare(
            series,
            minimum=max(30, period * 2),
        )

        result = STL(
            values,
            period=period,
            robust=True,
        ).fit()

        trend = np.asarray(result.trend)
        seasonal = np.asarray(result.seasonal)
        residual = np.asarray(result.resid)

        def strength(component: np.ndarray) -> float:
            denominator = np.var(component + residual)

            if denominator <= np.finfo(float).eps:
                return 0.0

            return float(
                np.clip(
                    1 - np.var(residual) / denominator,
                    0,
                    1,
                )
            )

        return {
            "method": "Robust STL",
            "period": period,
            "observed": values.tolist(),
            "trend": trend.tolist(),
            "seasonal": seasonal.tolist(),
            "residual": residual.tolist(),
            "trend_strength": strength(trend),
            "seasonal_strength": strength(seasonal),
        }
