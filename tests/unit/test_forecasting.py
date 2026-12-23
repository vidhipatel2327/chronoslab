"""Tests for forecasting algorithms and evaluation metrics."""

import numpy as np
import pandas as pd
import pytest
from chronoslab.core.exceptions import (
    EvaluationError,
    ForecastingError,
)
from chronoslab.evaluation.metrics import forecast_metrics
from chronoslab.forecasting.factory import create_forecaster
from chronoslab.forecasting.schemas import (
    ForecastConfig,
    StatisticalModelConfig,
)


def make_model(name, **kwargs):
    return create_forecaster(
        StatisticalModelConfig(model=name),
        ForecastConfig(**kwargs),
    )


@pytest.fixture
def seasonal_series():
    time = np.arange(240)

    return pd.Series(
        100 + 0.1 * time + 10 * np.sin(2 * np.pi * time / 24),
        index=pd.date_range(
            "2025-01-01",
            periods=240,
            freq="h",
        ),
    )


def test_naive_forecast():
    model = make_model("naive").fit(pd.Series([1, 2, 3, 4, 5]))

    assert model.forecast(3).predictions == [5, 5, 5]


def test_drift_forecast():
    model = make_model("drift").fit(pd.Series([2, 4, 6, 8, 10]))

    assert model.forecast(3).predictions == [12, 14, 16]


def test_seasonal_naive_forecast():
    model = make_model(
        "seasonal_naive",
        seasonal_period=3,
    ).fit(pd.Series([1, 2, 3] * 4))

    assert model.forecast(5).predictions == [1, 2, 3, 1, 2]


def test_moving_average_forecast():
    model = make_model(
        "moving_average",
        moving_average_window=2,
    ).fit(pd.Series([1, 2, 3, 4]))

    assert model.forecast(2).predictions == [3.5, 3.75]


def test_forecast_requires_training():
    with pytest.raises(ForecastingError):
        make_model("naive").forecast(5)


def test_invalid_horizon(seasonal_series):
    model = make_model("naive").fit(seasonal_series)

    with pytest.raises(ForecastingError):
        model.forecast(0)


def test_missing_training_values():
    with pytest.raises(ForecastingError):
        make_model("naive").fit(pd.Series([1, np.nan, 3]))


def test_insufficient_training_values():
    with pytest.raises(ForecastingError):
        make_model("naive").fit(pd.Series([1, 2]))


def test_future_timestamps(seasonal_series):
    result = make_model("naive").fit(seasonal_series).forecast(5)

    assert len(result.timestamps) == 5

    expected = seasonal_series.index[-1] + pd.Timedelta(hours=1)

    assert result.timestamps[0] == expected.isoformat()


def test_prediction_intervals(seasonal_series):
    result = make_model("naive").fit(seasonal_series).forecast(10)

    assert len(result.lower_bound) == 10
    assert len(result.upper_bound) == 10

    assert all(
        lower <= prediction <= upper
        for lower, prediction, upper in zip(
            result.lower_bound,
            result.predictions,
            result.upper_bound,
            strict=True,
        )
    )


def test_interval_uncertainty_growth(seasonal_series):
    result = make_model("naive").fit(seasonal_series).forecast(10)

    first = result.upper_bound[0] - result.lower_bound[0]
    last = result.upper_bound[-1] - result.lower_bound[-1]

    assert last > first


@pytest.mark.parametrize(
    "name",
    ["simple_exponential", "holt", "holt_winters"],
)
def test_exponential_models(name, seasonal_series):
    result = make_model(name).fit(seasonal_series).forecast(24)

    assert len(result.predictions) == 24
    assert np.isfinite(result.predictions).all()


def test_arima_forecast():
    rng = np.random.default_rng(42)

    series = pd.Series(rng.normal(0, 1, 300).cumsum())

    model = create_forecaster(
        StatisticalModelConfig(
            model="arima",
            order=(0, 1, 0),
        )
    )

    result = model.fit(series).forecast(12)

    assert len(result.predictions) == 12
    assert len(result.lower_bound) == 12
    assert len(result.upper_bound) == 12


def test_sarima_forecast():
    rng = np.random.default_rng(42)

    series = pd.Series(rng.normal(0, 1, 240).cumsum())

    model = create_forecaster(
        StatisticalModelConfig(
            model="sarima",
            order=(0, 1, 0),
            seasonal_order=(0, 0, 0, 12),
        )
    )

    result = model.fit(series).forecast(12)

    assert len(result.predictions) == 12
    assert np.isfinite(result.predictions).all()


def test_forecast_serialization(seasonal_series):
    result = make_model("naive").fit(seasonal_series).forecast(5)

    assert "predictions" in result.model_dump_json()


def test_repeated_predictions_are_consistent(seasonal_series):
    model = make_model("moving_average").fit(seasonal_series)

    assert model.forecast(5).predictions == model.forecast(5).predictions


def test_perfect_forecast_metrics():
    result = forecast_metrics(
        [1, 2, 3],
        [1, 2, 3],
    )

    assert result["mae"] == 0
    assert result["rmse"] == 0
    assert result["r2"] == 1


def test_known_forecast_error():
    result = forecast_metrics(
        [10, 20, 30],
        [12, 18, 32],
    )

    assert result["mae"] == pytest.approx(2)
    assert result["rmse"] == pytest.approx(2)


def test_zero_actual_metrics():
    result = forecast_metrics(
        [0, 0],
        [0, 1],
    )

    assert result["mape"] is None
    assert result["smape"] == pytest.approx(100)


def test_mase():
    result = forecast_metrics(
        [5, 6],
        [4, 5],
        training=[1, 2, 3, 4],
    )

    assert result["mase"] == pytest.approx(1)


def test_metric_length_validation():
    with pytest.raises(EvaluationError):
        forecast_metrics([1, 2], [1])


def test_nonfinite_metrics_rejected():
    with pytest.raises(EvaluationError):
        forecast_metrics([1, np.nan], [1, 2])
