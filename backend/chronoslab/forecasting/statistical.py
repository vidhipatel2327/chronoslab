"""Statistical forecasting models powered by Statsmodels."""

import numpy as np
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.holtwinters import (
    ExponentialSmoothing,
    Holt,
    SimpleExpSmoothing,
)
from statsmodels.tsa.statespace.sarimax import SARIMAX

from chronoslab.core.exceptions import ForecastingError
from chronoslab.forecasting.base import BaseForecaster
from chronoslab.forecasting.schemas import (
    ForecastConfig,
    StatisticalModelConfig,
)


class StatisticalForecaster(BaseForecaster):
    """Unified implementation of statistical models."""

    def __init__(
        self,
        model_config: StatisticalModelConfig,
        config: ForecastConfig | None = None,
    ) -> None:
        super().__init__(config)

        self.model_config = model_config
        self.model_name = model_config.model

        self.result = None

    def _fit(self, values: np.ndarray) -> None:
        name = self.model_config.model
        config = self.model_config

        if name == "simple_exponential":
            model = SimpleExpSmoothing(
                values,
                initialization_method="estimated",
            )

        elif name == "holt":
            model = Holt(
                values,
                damped_trend=config.damped_trend,
                initialization_method="estimated",
            )

        elif name == "holt_winters":
            period = self.config.seasonal_period

            if len(values) < period * 2:
                raise ForecastingError("Holt-Winters requires two seasonal cycles.")

            if (config.trend == "mul" or config.seasonal == "mul") and np.any(values <= 0):
                raise ForecastingError("Multiplicative components require positive data.")

            model = ExponentialSmoothing(
                values,
                trend=config.trend,
                seasonal=config.seasonal,
                seasonal_periods=period,
                damped_trend=config.damped_trend,
                initialization_method="estimated",
            )

        elif name == "arima":
            model = ARIMA(
                values,
                order=config.order,
            )

        elif name == "sarima":
            model = SARIMAX(
                values,
                order=config.order,
                seasonal_order=config.seasonal_order,
            )

        else:
            raise ForecastingError(f"Unsupported statistical model: {name}")

        if name == "sarima":
            self.result = model.fit(
                disp=False,
                maxiter=100,
            )
        else:
            self.result = model.fit()

        optimizer = getattr(self.result, "mle_retvals", None)

        if isinstance(optimizer, dict):
            if optimizer.get("converged") is False:
                raise ForecastingError(f"{name} optimization did not converge.")

    def _predict(self, horizon: int) -> np.ndarray:
        if self.result is None:
            raise ForecastingError("Statistical model is not fitted.")

        return np.asarray(
            self.result.forecast(horizon),
            dtype=float,
        )

    def _intervals(self, horizon, predictions):
        if self.model_config.model not in {"arima", "sarima"}:
            return None, None, None

        forecast = self.result.get_forecast(steps=horizon)

        intervals = np.asarray(forecast.conf_int(alpha=1 - self.config.confidence_level))

        return (
            intervals[:, 0],
            intervals[:, 1],
            "Statsmodels model-based prediction intervals",
        )
