"""Mathematical forecasting baselines."""

import numpy as np
from scipy.stats import norm

from chronoslab.core.exceptions import ForecastingError
from chronoslab.forecasting.base import BaseForecaster


class NaiveForecaster(BaseForecaster):
    """Forecast using the most recent observation."""

    model_name = "Naive"

    def _fit(self, values: np.ndarray) -> None:
        self.last_value = float(values[-1])

        self.sigma = float(np.sqrt(np.mean(np.diff(values) ** 2)))

    def _predict(self, horizon: int) -> np.ndarray:
        return np.full(horizon, self.last_value)

    def _intervals(self, horizon, predictions):
        z = norm.ppf((1 + self.config.confidence_level) / 2)

        uncertainty = z * self.sigma * np.sqrt(np.arange(1, horizon + 1))

        return (
            predictions - uncertainty,
            predictions + uncertainty,
            "Approximate Gaussian random-walk intervals",
        )


class SeasonalNaiveForecaster(BaseForecaster):
    """Repeat observations from the most recent season."""

    model_name = "Seasonal Naive"

    def _fit(self, values: np.ndarray) -> None:
        period = self.config.seasonal_period

        if len(values) < period * 2:
            raise ForecastingError("At least two seasonal cycles are required.")

        self.last_season = values[-period:].copy()

        residuals = values[period:] - values[:-period]

        self.sigma = float(np.sqrt(np.mean(residuals**2)))

    def _predict(self, horizon: int) -> np.ndarray:
        return np.resize(self.last_season, horizon)

    def _intervals(self, horizon, predictions):
        z = norm.ppf((1 + self.config.confidence_level) / 2)

        cycles = np.ceil(np.arange(1, horizon + 1) / self.config.seasonal_period)

        uncertainty = z * self.sigma * np.sqrt(cycles)

        return (
            predictions - uncertainty,
            predictions + uncertainty,
            "Approximate seasonal random-walk intervals",
        )


class DriftForecaster(BaseForecaster):
    """Extrapolate the historical average rate of change."""

    model_name = "Drift"

    def _fit(self, values: np.ndarray) -> None:
        self.last_value = float(values[-1])

        self.slope = float((values[-1] - values[0]) / (len(values) - 1))

    def _predict(self, horizon: int) -> np.ndarray:
        steps = np.arange(1, horizon + 1)

        return self.last_value + self.slope * steps


class MovingAverageForecaster(BaseForecaster):
    """Recursively forecast using a rolling historical mean."""

    model_name = "Moving Average"

    def _fit(self, values: np.ndarray) -> None:
        window = self.config.moving_average_window

        if len(values) < window:
            raise ForecastingError("Insufficient observations for moving average.")

        self.window_values = values[-window:].tolist()

    def _predict(self, horizon: int) -> np.ndarray:
        history = self.window_values.copy()
        predictions = []

        for _ in range(horizon):
            prediction = float(np.mean(history))

            predictions.append(prediction)
            history.append(prediction)
            history.pop(0)

        return np.asarray(predictions)
