"""Integrated forecasting experiment execution."""

from collections.abc import Callable
from time import perf_counter

import numpy as np
import pandas as pd

from chronoslab.core.exceptions import ExperimentError
from chronoslab.evaluation.metrics import forecast_metrics
from chronoslab.experiments.manager import ExperimentManager
from chronoslab.experiments.schemas import ExperimentCreate
from chronoslab.forecasting.base import BaseForecaster
from chronoslab.registry.manager import ModelRegistry
from chronoslab.utils.fingerprints import dataframe_fingerprint


class ExperimentRunner:
    """Execute and persist reproducible forecasting experiments."""

    def __init__(
        self,
        experiments: ExperimentManager,
        registry: ModelRegistry,
    ):
        self.experiments = experiments
        self.registry = registry

    def run(
        self,
        name: str,
        dataset_name: str,
        series: pd.Series,
        factory: Callable[[], BaseForecaster],
        configuration: dict | None = None,
        horizon: int = 24,
        seasonal_period: int = 1,
        register_model: bool = True,
    ) -> dict:
        """Train, evaluate, track, and optionally register a model."""

        if not 1 <= horizon <= 1000:
            raise ExperimentError("Invalid forecast horizon.")

        if len(series) <= horizon + 30:
            raise ExperimentError("Insufficient experiment observations.")

        model = factory()

        experiment = self.experiments.create(
            ExperimentCreate(
                name=name,
                model_name=model.model_name,
                dataset_name=dataset_name,
                dataset_hash=dataframe_fingerprint(series.to_frame(name="target")),
                configuration={
                    **(configuration or {}),
                    "horizon": horizon,
                    "seasonal_period": seasonal_period,
                },
            )
        )

        self.experiments.transition(experiment.id, "running")

        started = perf_counter()

        try:
            numeric = pd.to_numeric(
                series,
                errors="coerce",
            ).replace([np.inf, -np.inf], np.nan)

            train = numeric.iloc[:-horizon].copy()
            test = numeric.iloc[-horizon:].copy()

            median = train.median()

            if not np.isfinite(median):
                raise ExperimentError("No valid training observations.")

            train = train.ffill().fillna(median)

            model.fit(train)

            forecast = model.forecast(horizon)

            actual = test.to_numpy(dtype=float)
            predicted = np.asarray(forecast.predictions)

            valid = np.isfinite(actual)

            metrics = forecast_metrics(
                actual[valid],
                predicted[valid],
                training=train.to_numpy(),
                seasonal_period=seasonal_period,
            )

            registered = None

            if register_model:
                registered = self.registry.register(
                    name=name,
                    forecaster=model,
                    experiment_id=experiment.id,
                    configuration=experiment.configuration,
                    metrics=metrics,
                )

            completed = self.experiments.transition(
                experiment.id,
                "completed",
                metrics=metrics,
                duration_seconds=perf_counter() - started,
            )

            return {
                "experiment": completed.model_dump(mode="json"),
                "forecast": forecast.model_dump(mode="json"),
                "registered_model": (
                    registered.model_dump(mode="json") if registered is not None else None
                ),
            }

        except Exception as exc:
            self.experiments.transition(
                experiment.id,
                "failed",
                error=str(exc),
                duration_seconds=perf_counter() - started,
            )

            raise ExperimentError(f"Experiment execution failed: {exc}") from exc
