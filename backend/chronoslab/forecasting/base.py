"""Abstract interface for ChronosLab forecasting models."""

from abc import ABC, abstractmethod
from time import perf_counter

import numpy as np
import pandas as pd

from chronoslab.core.exceptions import ForecastingError
from chronoslab.forecasting.schemas import (
    ForecastConfig,
    ForecastResult,
)


class BaseForecaster(ABC):
    """Common training and prediction lifecycle."""

    model_name = "base"

    def __init__(
        self,
        config: ForecastConfig | None = None,
    ) -> None:
        self.config = config or ForecastConfig()

        self.history: pd.Series | None = None
        self.frequency = None
        self.fitted = False
        self.training_seconds = 0.0

    def fit(self, series: pd.Series):
        """Validate observations and train the model."""

        self.fitted = False
        self.frequency = None

        values = pd.to_numeric(series, errors="coerce").astype(float)

        if len(values) < 3:
            raise ForecastingError("At least three observations are required.")

        if not np.isfinite(values.to_numpy()).all():
            raise ForecastingError("Training observations must be finite.")

        if not values.index.is_monotonic_increasing:
            raise ForecastingError("Training observations must be sorted.")

        if values.index.has_duplicates:
            raise ForecastingError("Training index must be unique.")

        if isinstance(values.index, pd.DatetimeIndex):
            with pd.option_context("future.infer_freq_returns_offset", True):
                self.frequency = pd.infer_freq(values.index)

            if self.frequency is None:
                raise ForecastingError("Training timestamps must be regular.")

        self.history = values.copy()

        started = perf_counter()

        try:
            self._fit(values.to_numpy())
        except ForecastingError:
            raise
        except Exception as exc:
            raise ForecastingError(f"{self.model_name} training failed: {exc}") from exc

        self.training_seconds = perf_counter() - started
        self.fitted = True

        return self

    def forecast(
        self,
        horizon: int | None = None,
    ) -> ForecastResult:
        """Generate standardized future predictions."""

        if not self.fitted or self.history is None:
            raise ForecastingError("Model must be trained before forecasting.")

        steps = self.config.horizon if horizon is None else horizon

        if not isinstance(steps, int) or not 1 <= steps <= 1000:
            raise ForecastingError("Forecast horizon must be between 1 and 1000.")

        started = perf_counter()

        try:
            predictions = np.asarray(
                self._predict(steps),
                dtype=float,
            )

            lower, upper, method = self._intervals(steps, predictions)

        except ForecastingError:
            raise
        except Exception as exc:
            raise ForecastingError(f"{self.model_name} prediction failed: {exc}") from exc

        if predictions.shape != (steps,):
            raise ForecastingError("Model returned an invalid prediction shape.")

        if not np.isfinite(predictions).all():
            raise ForecastingError("Model returned non-finite predictions.")

        if lower is not None and upper is not None:
            lower = np.asarray(lower, dtype=float)
            upper = np.asarray(upper, dtype=float)

            if lower.shape != (steps,) or upper.shape != (steps,):
                raise ForecastingError("Invalid interval shape.")

            if not (np.isfinite(lower).all() and np.isfinite(upper).all()):
                raise ForecastingError("Non-finite intervals.")

        timestamps = []

        if self.frequency is not None:
            index = pd.date_range(
                start=self.history.index[-1],
                periods=steps + 1,
                freq=self.frequency,
            )[1:]

            timestamps = [value.isoformat() for value in index]

        return ForecastResult(
            model_name=self.model_name,
            horizon=steps,
            predictions=predictions.tolist(),
            timestamps=timestamps,
            lower_bound=(lower.tolist() if lower is not None else None),
            upper_bound=(upper.tolist() if upper is not None else None),
            confidence_level=(self.config.confidence_level if lower is not None else None),
            interval_method=method,
            training_seconds=self.training_seconds,
            prediction_seconds=perf_counter() - started,
            training_observations=len(self.history),
        )

    @abstractmethod
    def _fit(self, values: np.ndarray) -> None:
        """Train the model implementation."""

    @abstractmethod
    def _predict(self, horizon: int) -> np.ndarray:
        """Generate future observations."""

    def _intervals(
        self,
        horizon: int,
        predictions: np.ndarray,
    ):
        """Return optional prediction intervals."""

        return None, None, None
