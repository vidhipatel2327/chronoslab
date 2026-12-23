"""Tests for model explanations and hypothetical scenarios."""

import numpy as np
import pandas as pd
import pytest
from chronoslab.core.exceptions import (
    ForecastingError,
    ModelTrainingError,
)
from chronoslab.explainability.importance import PermutationAnalyzer
from chronoslab.explainability.scenarios import ScenarioSimulator
from chronoslab.explainability.schemas import (
    ExplanationConfig,
    ScenarioConfig,
)
from chronoslab.explainability.sensitivity import SensitivityAnalyzer
from chronoslab.explainability.shap_engine import SHAPExplainer
from chronoslab.features.schemas import FeatureConfig
from chronoslab.forecasting.baselines import NaiveForecaster
from chronoslab.ml.forecaster import MLForecaster
from chronoslab.ml.schemas import MLModelConfig


@pytest.fixture
def series():
    time = np.arange(180)

    return pd.Series(
        100 + 0.1 * time + 10 * np.sin(2 * np.pi * time / 24),
        index=pd.date_range(
            "2025-01-01",
            periods=180,
            freq="h",
        ),
    )


@pytest.fixture
def model(series):
    return MLForecaster(
        MLModelConfig(
            model="ridge",
            feature_config=FeatureConfig(
                lags=[1, 2, 24],
                rolling_windows=[6],
                exponential_spans=[6],
            ),
        )
    ).fit(series)


@pytest.fixture
def explainer():
    return SHAPExplainer(
        ExplanationConfig(
            background_size=8,
            sample_size=2,
        )
    )


@pytest.fixture
def explanation(model, explainer):
    return explainer.explain(model)


def test_prepared_features(model, explainer):
    features = explainer.prepare_features(model)

    assert len(features) == model.training_rows
    assert np.isfinite(features.to_numpy()).all()


def test_untrained_explanation(explainer):
    with pytest.raises(ModelTrainingError):
        explainer.explain(MLForecaster())


def test_explanation_sample_count(explanation):
    assert explanation["samples"] == 2


def test_global_importance(explanation):
    assert len(explanation["global_importance"]) == explanation["feature_count"]


def test_local_explanation(explanation):
    assert len(explanation["local_explanations"]) == 2


def test_shap_additivity(explanation):
    assert explanation["maximum_reconstruction_error"] < 1e-5


def test_contribution_reconstruction(explanation):
    local = explanation["local_explanations"][0]

    reconstructed = local["base_value"] + sum(
        item["contribution"] for item in local["contributions"]
    )

    assert reconstructed == pytest.approx(
        local["prediction"],
        abs=1e-5,
    )


def test_global_importance_order(explanation):
    values = [item["mean_absolute_shap"] for item in explanation["global_importance"]]

    assert values == sorted(values, reverse=True)


def test_permutation_importance(model, explainer):
    features = explainer.prepare_features(model)

    actual = model.history.loc[features.index].to_numpy()

    result = PermutationAnalyzer(ExplanationConfig(permutation_repeats=2)).analyze(
        model,
        features.tail(30),
        actual[-30:],
    )

    assert len(result["importance"]) == features.shape[1]


def test_invalid_permutation_dimensions(model, explainer):
    features = explainer.prepare_features(model)

    with pytest.raises(ModelTrainingError):
        PermutationAnalyzer().analyze(model, features, [1, 2])


def test_percentage_scenario(series):
    scenario = ScenarioConfig(
        name="Increase",
        magnitude=10,
        affected_observations=12,
    )

    result = ScenarioSimulator().modify_history(series, scenario)

    np.testing.assert_allclose(
        result.iloc[-12:],
        series.iloc[-12:] * 1.1,
    )


def test_absolute_scenario(series):
    result = ScenarioSimulator().modify_history(
        series,
        ScenarioConfig(
            name="Absolute",
            operation="absolute",
            magnitude=20,
            affected_observations=5,
        ),
    )

    np.testing.assert_allclose(
        result.iloc[-5:],
        series.iloc[-5:] + 20,
    )


def test_replacement_scenario(series):
    result = ScenarioSimulator().modify_history(
        series,
        ScenarioConfig(
            name="Replace",
            operation="replace",
            magnitude=200,
            affected_observations=5,
        ),
    )

    assert (result.iloc[-5:] == 200).all()


def test_scenario_preserves_original(series):
    original = series.copy()

    ScenarioSimulator().modify_history(
        series,
        ScenarioConfig(name="Test"),
    )

    pd.testing.assert_series_equal(original, series)


def test_invalid_scenario_length(series):
    with pytest.raises(ForecastingError):
        ScenarioSimulator().modify_history(
            series,
            ScenarioConfig(
                name="Invalid",
                affected_observations=1000,
            ),
        )


def test_zero_change_scenario(model):
    result = ScenarioSimulator().compare(
        model,
        [
            ScenarioConfig(
                name="Unchanged",
                magnitude=0,
            )
        ],
        horizon=6,
    )

    np.testing.assert_allclose(
        result["baseline"],
        result["scenarios"][0]["predictions"],
    )


def test_scenario_preserves_model(model):
    original = model.forecast(6).predictions

    ScenarioSimulator().compare(
        model,
        [
            ScenarioConfig(
                name="Increase",
                magnitude=20,
            )
        ],
        horizon=6,
    )

    np.testing.assert_allclose(
        original,
        model.forecast(6).predictions,
    )


def test_scenario_comparison(model):
    result = ScenarioSimulator().compare(
        model,
        [
            ScenarioConfig(name="A", magnitude=10),
            ScenarioConfig(name="B", magnitude=-10),
        ],
        horizon=6,
    )

    assert len(result["scenarios"]) == 2
    assert len(result["baseline"]) == 6


def test_retrained_scenario(series):
    result = ScenarioSimulator().compare_retrained(
        series,
        NaiveForecaster,
        ScenarioConfig(
            name="Increase",
            operation="absolute",
            magnitude=10,
        ),
        horizon=5,
    )

    assert result["mean_change"] == pytest.approx(10)


def test_sensitivity_analysis(model):
    result = SensitivityAnalyzer().analyze(
        model,
        magnitudes=[-10, 0, 10],
        horizon=6,
    )

    assert len(result["sensitivity"]) == 3

    assert result["sensitivity"][1]["forecast_change"] == pytest.approx(0)


def test_invalid_sensitivity(model):
    with pytest.raises(ForecastingError):
        SensitivityAnalyzer().analyze(model, magnitudes=[])


def test_invalid_scenario_configuration():
    with pytest.raises(ValueError):
        ScenarioConfig(
            name="Invalid",
            affected_observations=0,
        )
