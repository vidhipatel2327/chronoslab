"""Tests for neural networks and deep learning forecasting."""

import numpy as np
import pandas as pd
import pytest
import torch
from chronoslab.core.exceptions import (
    ForecastingError,
    ModelTrainingError,
)
from chronoslab.deep_learning.device import resolve_device
from chronoslab.deep_learning.forecaster import (
    DeepLearningForecaster,
)
from chronoslab.deep_learning.networks import create_network
from chronoslab.deep_learning.schemas import DeepLearningConfig
from chronoslab.deep_learning.sequences import create_sequences
from chronoslab.forecasting.schemas import ForecastConfig


@pytest.fixture
def series():
    time = np.arange(180)

    return pd.Series(
        100 + 0.05 * time + 10 * np.sin(2 * np.pi * time / 24),
        index=pd.date_range(
            "2025-01-01",
            periods=180,
            freq="h",
        ),
    )


def small_config(name="lstm", **kwargs):
    parameters = {
        "model": name,
        "lookback": 12,
        "hidden_size": 8,
        "num_layers": 1,
        "epochs": 3,
        "batch_size": 32,
        "patience": 2,
        "dropout": 0.0,
        "device": "cpu",
    }

    parameters.update(kwargs)

    return DeepLearningConfig(**parameters)


@pytest.fixture
def trained_model(series):
    return DeepLearningForecaster(small_config("mlp")).fit(series)


def test_sequence_dimensions():
    x, y = create_sequences(np.arange(10), 3)

    assert x.shape == (7, 3, 1)
    assert y.shape == (7,)


def test_sequence_target_alignment():
    x, y = create_sequences(np.arange(10), 3)

    np.testing.assert_array_equal(x[0, :, 0], [0, 1, 2])

    assert y[0] == 3


def test_invalid_sequence_lookback():
    with pytest.raises(ModelTrainingError):
        create_sequences(np.arange(10), 1)


def test_insufficient_sequence_data():
    with pytest.raises(ModelTrainingError):
        create_sequences(np.arange(3), 5)


def test_nonfinite_sequences():
    with pytest.raises(ModelTrainingError):
        create_sequences(np.array([1, 2, np.nan, 4]), 2)


@pytest.mark.parametrize("name", ["lstm", "gru", "mlp"])
def test_network_output_shape(name):
    model = create_network(small_config(name))

    result = model(torch.randn(4, 12, 1))

    assert result.shape == (4,)


@pytest.mark.parametrize("name", ["lstm", "gru", "mlp"])
def test_neural_forecast(name, series):
    model = DeepLearningForecaster(small_config(name)).fit(series)

    result = model.forecast(5)

    assert len(result.predictions) == 5
    assert np.isfinite(result.predictions).all()
    assert len(result.timestamps) == 5


def test_cpu_device():
    assert resolve_device("cpu").type == "cpu"


def test_automatic_device():
    assert resolve_device("auto").type in {"cpu", "mps", "cuda"}


def test_invalid_device():
    with pytest.raises(ModelTrainingError):
        resolve_device("invalid")


def test_forecast_requires_training():
    model = DeepLearningForecaster(small_config())

    with pytest.raises(ForecastingError):
        model.forecast(5)


def test_insufficient_training_data(series):
    model = DeepLearningForecaster(small_config())

    with pytest.raises(ForecastingError):
        model.fit(series.iloc[:15])


def test_training_history(trained_model):
    history = trained_model.training_history

    assert 1 <= len(history) <= 3

    assert all(item["train_loss"] >= 0 for item in history)


def test_validation_history(trained_model):
    assert all(np.isfinite(item["validation_loss"]) for item in trained_model.training_history)


def test_best_checkpoint(trained_model):
    assert trained_model.best_epoch >= 1

    assert np.isfinite(trained_model.best_validation_loss)


def test_parameter_count(trained_model):
    assert trained_model.parameter_count > 0


def test_scaler_training_only(trained_model, series):
    split = int(len(series) * 0.85)

    assert trained_model.scaler.mean_[0] == pytest.approx(series.iloc[:split].mean())


def test_recursive_prefix_consistency(trained_model):
    short = trained_model.forecast(3).predictions
    long = trained_model.forecast(6).predictions

    np.testing.assert_allclose(short, long[:3])


def test_forecast_preserves_history(trained_model):
    original = trained_model.history.copy()

    trained_model.forecast(5)

    pd.testing.assert_series_equal(original, trained_model.history)


def test_forecast_metadata(trained_model):
    result = trained_model.forecast(3)

    assert result.metadata["device"] == "cpu"
    assert result.metadata["parameters"] > 0


def test_training_summary(trained_model):
    result = trained_model.training_summary()

    assert result["model"] == "mlp"
    assert len(result["history"]) > 0


def test_training_summary_requires_fit():
    with pytest.raises(ForecastingError):
        DeepLearningForecaster(small_config()).training_summary()


def test_invalid_configuration():
    with pytest.raises(ValueError):
        DeepLearningConfig(lookback=0)


def test_standardized_forecast_result(series):
    model = DeepLearningForecaster(
        small_config("mlp"),
        ForecastConfig(horizon=4),
    ).fit(series)

    result = model.forecast()

    assert result.horizon == 4
    assert result.model_name == "mlp"


def test_early_stopping(series):
    model = DeepLearningForecaster(
        small_config(
            "mlp",
            epochs=10,
            patience=2,
            min_delta=1000000,
        )
    ).fit(series)

    assert model.stopped_early
    assert len(model.training_history) == 3


def test_repeatable_cpu_training(series):
    first = DeepLearningForecaster(small_config("mlp")).fit(series)

    second = DeepLearningForecaster(small_config("mlp")).fit(series)

    np.testing.assert_allclose(
        first.forecast(3).predictions,
        second.forecast(3).predictions,
        rtol=1e-5,
        atol=1e-5,
    )
