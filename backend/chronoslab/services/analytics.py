"""Application-level analytical operations."""

import numpy as np
import pandas as pd

from chronoslab.anomaly.engine import AnomalyDetector
from chronoslab.api.schemas import (
    AnomalyRequest,
    BacktestRequest,
    DatasetSelection,
    ForecastRequest,
    ModelSelection,
)
from chronoslab.core.exceptions import DataValidationError
from chronoslab.evaluation.comparison import ModelComparator
from chronoslab.experiments.manager import ExperimentManager
from chronoslab.forecasting.factory import create_forecaster
from chronoslab.forecasting.schemas import (
    ForecastConfig,
    StatisticalModelConfig,
)
from chronoslab.preprocessing.temporal import TemporalPreprocessor
from chronoslab.registry.manager import ModelRegistry
from chronoslab.services.dataset_store import DatasetStore
from chronoslab.services.experiment_runner import ExperimentRunner


def build_forecaster(
    selection: ModelSelection,
    config: ForecastConfig,
):
    """Instantiate any supported forecasting model."""

    if selection.family == "statistical":
        return create_forecaster(
            StatisticalModelConfig.model_validate(selection.parameters),
            config,
        )

    if selection.family == "machine_learning":
        from chronoslab.ml.forecaster import MLForecaster
        from chronoslab.ml.schemas import MLModelConfig

        return MLForecaster(
            MLModelConfig.model_validate(selection.parameters),
            config,
        )

    from chronoslab.deep_learning.forecaster import (
        DeepLearningForecaster,
    )
    from chronoslab.deep_learning.schemas import (
        DeepLearningConfig,
    )

    return DeepLearningForecaster(
        DeepLearningConfig.model_validate(selection.parameters),
        config,
    )


def load_series(
    selection: DatasetSelection,
) -> pd.Series:
    """Retrieve and normalize a registered time series."""

    dataframe = DatasetStore().load(selection.dataset_id)

    if selection.target_column not in dataframe.columns:
        raise DataValidationError("Selected target column does not exist.")

    if selection.target_column == selection.timestamp_column:
        raise DataValidationError("Timestamp and target columns must differ.")

    temporal = TemporalPreprocessor().prepare(
        dataframe,
        selection.timestamp_column,
        frequency=selection.frequency,
    )

    series = pd.to_numeric(
        temporal[selection.target_column],
        errors="coerce",
    ).replace([np.inf, -np.inf], np.nan)

    series = series.tail(selection.history_limit).copy()

    if len(series) < 30:
        raise DataValidationError("At least 30 observations are required.")

    if series.notna().sum() < 3:
        raise DataValidationError("Insufficient numeric target values.")

    return series


def clean_history(series: pd.Series) -> pd.Series:
    """Resolve missing historical observations."""

    median = series.median()

    if not np.isfinite(median):
        raise DataValidationError("No finite historical observations.")

    return series.ffill().fillna(median)


def serialize_history(series: pd.Series) -> dict:
    """Serialize time-series observations for visualization."""

    return {
        "timestamps": [value.isoformat() for value in series.index],
        "values": [
            float(value) if np.isfinite(value) else None for value in series.to_numpy(dtype=float)
        ],
    }


def run_forecast(
    request: ForecastRequest,
    database,
    progress,
) -> dict:
    """Execute forecasting with optional holdout evaluation."""

    progress(10, "Loading dataset")

    series = load_series(request)

    def factory():
        return build_forecaster(
            request.model,
            request.forecast,
        )

    progress(25, "Training forecasting model")

    if request.evaluate:
        metadata = DatasetStore().get(request.dataset_id)

        runner = ExperimentRunner(
            ExperimentManager(database),
            ModelRegistry(database),
        )

        result = runner.run(
            name=request.experiment_name,
            dataset_name=metadata["name"],
            series=series,
            factory=factory,
            configuration=request.model_dump(mode="json"),
            horizon=request.forecast.horizon,
            seasonal_period=(request.forecast.seasonal_period),
            register_model=request.register_model,
        )

        horizon = request.forecast.horizon

        result["actual"] = serialize_history(series.iloc[-horizon:])

        result["history"] = serialize_history(series.iloc[:-horizon].tail(500))

        result["mode"] = "holdout"

    else:
        if request.register_model:
            raise DataValidationError("Registration requires an evaluated experiment.")

        model = factory().fit(clean_history(series))

        forecast = model.forecast()

        result = {
            "mode": "future",
            "forecast": forecast.model_dump(mode="json"),
            "history": serialize_history(series.tail(500)),
            "actual": None,
            "experiment": None,
            "registered_model": None,
        }

    progress(95, "Preparing forecast results")

    return result


def run_anomaly(
    request: AnomalyRequest,
    progress,
) -> dict:
    """Execute retrospective anomaly analysis."""

    progress(10, "Loading dataset")

    series = load_series(request)

    progress(30, "Detecting anomalies")

    observed = series.notna().to_numpy()

    cleaned = clean_history(series)

    result = AnomalyDetector(request.anomaly).detect(cleaned)

    progress(95, "Preparing anomaly results")

    return {
        "history": serialize_history(series),
        "observed_mask": observed.tolist(),
        "imputed_observations": int((~observed).sum()),
        "detection": result.model_dump(mode="json"),
    }


def run_backtest(
    request: BacktestRequest,
    progress,
) -> dict:
    """Execute chronological model comparison."""

    progress(10, "Loading dataset")

    series = load_series(request)

    config = ForecastConfig(
        horizon=request.backtest.horizon,
        seasonal_period=max(
            2,
            request.backtest.seasonal_period,
        ),
    )

    factories = {
        name: (lambda selection=selection: build_forecaster(selection, config))
        for name, selection in request.models.items()
    }

    progress(25, "Running chronological backtests")

    result = ModelComparator().compare(
        series,
        factories,
        request.backtest,
        baseline=request.baseline,
    )

    progress(95, "Preparing model leaderboard")

    return result
