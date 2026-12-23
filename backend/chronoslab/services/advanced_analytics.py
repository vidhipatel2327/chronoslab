"""Application services for explainability and scenario analysis."""

from chronoslab.api.advanced_schemas import (
    ExplainabilityRequest,
    ScenarioRequest,
    SensitivityRequest,
)
from chronoslab.core.exceptions import DataValidationError
from chronoslab.explainability.importance import PermutationAnalyzer
from chronoslab.explainability.scenarios import ScenarioSimulator
from chronoslab.explainability.sensitivity import SensitivityAnalyzer
from chronoslab.explainability.shap_engine import SHAPExplainer
from chronoslab.forecasting.schemas import ForecastConfig
from chronoslab.ml.forecaster import MLForecaster
from chronoslab.services.analytics import (
    build_forecaster,
    clean_history,
    load_series,
)


def train_explainable_model(request, progress):
    """Train a supported classical machine learning model."""

    if request.model.family != "machine_learning":
        raise DataValidationError("This operation requires a classical machine learning model.")

    progress(10, "Loading historical observations")

    series = clean_history(load_series(request))

    progress(25, "Training explainable forecasting model")

    model = build_forecaster(
        request.model,
        ForecastConfig(),
    )

    if not isinstance(model, MLForecaster):
        raise DataValidationError("Unsupported explanation model.")

    model.fit(series)

    return model


def run_explainability(
    request: ExplainabilityRequest,
    progress,
) -> dict:
    """Calculate SHAP and optional permutation importance."""

    model = train_explainable_model(request, progress)

    progress(45, "Calculating SHAP contributions")

    explainer = SHAPExplainer(request.explanation)

    explanations = explainer.explain(model)

    permutation = None

    if request.include_permutation:
        progress(75, "Calculating permutation importance")

        features = explainer.prepare_features(model).tail(request.permutation_observations)

        actual = model.history.loc[features.index].to_numpy()

        permutation = PermutationAnalyzer(request.explanation).analyze(
            model,
            features,
            actual,
        )

    progress(95, "Preparing explanation results")

    return {
        "model": model.model_name,
        "scope": "historical_in_sample",
        "shap": explanations,
        "permutation": permutation,
        "interpretation": (
            "Feature contributions describe model behavior and do not establish causation."
        ),
    }


def run_scenarios(
    request: ScenarioRequest,
    progress,
) -> dict:
    """Compare hypothetical historical scenarios."""

    model = train_explainable_model(request, progress)

    progress(50, "Simulating hypothetical scenarios")

    result = ScenarioSimulator().compare(
        model,
        request.scenarios,
        request.horizon,
    )

    result["interpretation"] = "Hypothetical model responses are not causal predictions."

    progress(95, "Preparing scenario comparison")

    return result


def run_sensitivity(
    request: SensitivityRequest,
    progress,
) -> dict:
    """Evaluate sensitivity to historical changes."""

    model = train_explainable_model(request, progress)

    progress(50, "Evaluating historical perturbations")

    result = SensitivityAnalyzer().analyze(
        model,
        magnitudes=request.magnitudes,
        affected_observations=(request.affected_observations),
        horizon=request.horizon,
    )

    result["interpretation"] = (
        "Sensitivity measurements describe the trained model's hypothetical responses."
    )

    progress(95, "Preparing sensitivity results")

    return result
