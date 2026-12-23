"""Factory for supported forecasting algorithms."""

from chronoslab.forecasting.base import BaseForecaster
from chronoslab.forecasting.baselines import (
    DriftForecaster,
    MovingAverageForecaster,
    NaiveForecaster,
    SeasonalNaiveForecaster,
)
from chronoslab.forecasting.schemas import (
    ForecastConfig,
    StatisticalModelConfig,
)
from chronoslab.forecasting.statistical import StatisticalForecaster


def create_forecaster(
    model_config: StatisticalModelConfig,
    forecast_config: ForecastConfig | None = None,
) -> BaseForecaster:
    """Instantiate a configured forecasting model."""

    baselines = {
        "naive": NaiveForecaster,
        "seasonal_naive": SeasonalNaiveForecaster,
        "drift": DriftForecaster,
        "moving_average": MovingAverageForecaster,
    }

    model_class = baselines.get(model_config.model)

    if model_class is not None:
        return model_class(forecast_config)

    return StatisticalForecaster(
        model_config,
        forecast_config,
    )
