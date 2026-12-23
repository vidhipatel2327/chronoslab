"""Tests for machine learning forecasting and optimization."""

import numpy as np
import pandas as pd
import pytest
from chronoslab.core.exceptions import (
    ForecastingError,
    ModelTrainingError,
)
from chronoslab.features.schemas import FeatureConfig
from chronoslab.forecasting.schemas import ForecastConfig
from chronoslab.ml.factory import create_regressor
from chronoslab.ml.forecaster import MLForecaster
from chronoslab.ml.optimizer import HyperparameterOptimizer
from chronoslab.ml.schemas import (
    MLModelConfig,
    OptimizationConfig,
)

MODELS = [
    "linear_regression",
    "ridge",
    "random_forest",
    "extra_trees",
    "gradient_boosting",
    "hist_gradient_boosting",
    "xgboost",
]


@pytest.fixture
def series():
    time = np.arange(240)

    return pd.Series(
        100 + 0.1 * time + 10 * np.sin(2 * np.pi * time / 24),
        index=pd.date_range(
            "2025-01-01",
            periods=240,
            freq="h",
        ),
    )


def small_config(name="ridge"):
    return MLModelConfig(
        model=name,
        n_estimators=10,
        max_depth=3,
        n_jobs=1,
        feature_config=FeatureConfig(
            lags=[1, 2, 24],
            rolling_windows=[6, 24],
            exponential_spans=[6],
        ),
    )


@pytest.mark.parametrize("name", MODELS)
def test_model_factory(name):
    model = create_regressor(small_config(name))

    assert hasattr(model, "fit")
    assert hasattr(model, "predict")


@pytest.mark.parametrize("name", MODELS)
def test_machine_learning_forecast(name, series):
    model = MLForecaster(small_config(name)).fit(series)

    result = model.forecast(6)

    assert len(result.predictions) == 6
    assert np.isfinite(result.predictions).all()
    assert len(result.timestamps) == 6


def test_forecast_requires_training():
    with pytest.raises(ForecastingError):
        MLForecaster().forecast(5)


def test_training_warmup(series):
    model = MLForecaster(small_config()).fit(series)

    assert model.training_rows == len(series) - 24


def test_insufficient_training_history(series):
    with pytest.raises(ForecastingError):
        MLForecaster(small_config()).fit(series.iloc[:40])


def test_forecast_does_not_modify_history(series):
    model = MLForecaster(small_config()).fit(series)

    original = model.history.copy()

    model.forecast(10)

    pd.testing.assert_series_equal(original, model.history)


def test_recursive_prefix_consistency(series):
    model = MLForecaster(small_config()).fit(series)

    short = model.forecast(5).predictions
    long = model.forecast(10).predictions

    np.testing.assert_allclose(short, long[:5])


def test_repeatable_forecasts(series):
    model = MLForecaster(small_config()).fit(series)

    np.testing.assert_allclose(
        model.forecast(5).predictions,
        model.forecast(5).predictions,
    )


def test_future_timestamp_alignment(series):
    model = MLForecaster(small_config()).fit(series)

    result = model.forecast(3)

    expected = series.index[-1] + pd.Timedelta(hours=1)

    assert result.timestamps[0] == expected.isoformat()


def test_feature_importance(series):
    model = MLForecaster(small_config("random_forest")).fit(series)

    importance = model.feature_importance()

    assert len(importance) > 0

    assert sum(item["importance"] for item in importance) == pytest.approx(1.0)


def test_linear_coefficient_importance(series):
    model = MLForecaster(small_config("ridge")).fit(series)

    importance = model.feature_importance()

    assert importance[0]["method"] == ("absolute_coefficient")


def test_untrained_feature_importance():
    with pytest.raises(ForecastingError):
        MLForecaster().feature_importance()


def test_non_datetime_forecasting(series):
    values = series.reset_index(drop=True)

    model = MLForecaster(small_config()).fit(values)

    result = model.forecast(5)

    assert len(result.predictions) == 5
    assert result.timestamps == []


def test_hyperparameter_search(series):
    result = HyperparameterOptimizer().search(
        series,
        small_config(),
        {"alpha": [0.1, 1.0]},
        OptimizationConfig(
            folds=2,
            horizon=3,
            max_trials=2,
        ),
    )

    assert result["completed_trials"] == 2
    assert result["total_trials"] == 2
    assert result["best_parameters"]["alpha"] in {0.1, 1.0}


def test_invalid_optimization_parameter(series):
    with pytest.raises(ModelTrainingError):
        HyperparameterOptimizer().search(
            series,
            small_config(),
            {"unknown": [1, 2]},
        )


def test_empty_optimization_grid(series):
    with pytest.raises(ModelTrainingError):
        HyperparameterOptimizer().search(
            series,
            small_config(),
            {},
        )


def test_insufficient_optimization_history(series):
    with pytest.raises(ModelTrainingError):
        HyperparameterOptimizer().search(
            series.iloc[:40],
            small_config(),
            {"alpha": [1.0]},
            OptimizationConfig(
                folds=3,
                horizon=10,
            ),
        )


def test_config_validation():
    with pytest.raises(ValueError):
        MLModelConfig(n_estimators=0)


def test_standardized_result(series):
    model = MLForecaster(
        small_config(),
        ForecastConfig(horizon=5),
    ).fit(series)

    result = model.forecast()

    assert result.model_name == "ridge"
    assert result.horizon == 5
    assert result.training_observations == len(series)
