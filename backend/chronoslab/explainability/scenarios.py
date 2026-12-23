"""Counterfactual historical scenario simulation."""

import copy
from collections.abc import Callable

import numpy as np
import pandas as pd

from chronoslab.core.exceptions import ForecastingError
from chronoslab.explainability.schemas import ScenarioConfig
from chronoslab.forecasting.base import BaseForecaster
from chronoslab.ml.forecaster import MLForecaster


class ScenarioSimulator:
    """Compare baseline forecasts with hypothetical histories."""

    def modify_history(
        self,
        series: pd.Series,
        scenario: ScenarioConfig,
    ) -> pd.Series:
        """Apply a hypothetical change without mutating input."""

        if scenario.affected_observations > len(series):
            raise ForecastingError("Scenario exceeds available history.")

        modified = series.astype(float).copy()

        count = scenario.affected_observations
        recent = modified.iloc[-count:]

        if scenario.operation == "percentage":
            modified.iloc[-count:] = recent * (1 + scenario.magnitude / 100)

        elif scenario.operation == "absolute":
            modified.iloc[-count:] = recent + scenario.magnitude

        else:
            modified.iloc[-count:] = scenario.magnitude

        if not np.isfinite(modified.to_numpy()).all():
            raise ForecastingError("Scenario generated non-finite observations.")

        return modified

    def compare(
        self,
        forecaster: MLForecaster,
        scenarios: list[ScenarioConfig],
        horizon: int = 24,
    ) -> dict:
        """Evaluate hypothetical histories using fixed model weights."""

        if not forecaster.fitted or forecaster.history is None:
            raise ForecastingError("Train the model before scenario simulation.")

        if not scenarios:
            raise ForecastingError("At least one scenario is required.")

        baseline = forecaster.forecast(horizon)

        baseline_values = np.asarray(
            baseline.predictions,
            dtype=float,
        )

        results = []

        for scenario in scenarios:
            modified = self.modify_history(
                forecaster.history,
                scenario,
            )

            simulated = copy.copy(forecaster)
            simulated.history = modified

            result = simulated.forecast(horizon)

            predictions = np.asarray(
                result.predictions,
                dtype=float,
            )

            difference = predictions - baseline_values

            baseline_mean = float(baseline_values.mean())

            scenario_mean = float(predictions.mean())

            percentage = (
                (scenario_mean - baseline_mean) / abs(baseline_mean) * 100
                if abs(baseline_mean) > 1e-12
                else None
            )

            results.append(
                {
                    "scenario": scenario.model_dump(),
                    "predictions": predictions.tolist(),
                    "difference": difference.tolist(),
                    "mean_prediction": scenario_mean,
                    "mean_change": float(difference.mean()),
                    "maximum_absolute_change": float(np.abs(difference).max()),
                    "percentage_change": percentage,
                }
            )

        return {
            "model": forecaster.model_name,
            "mode": "fixed_model_historical_perturbation",
            "horizon": horizon,
            "timestamps": baseline.timestamps,
            "baseline": baseline.predictions,
            "scenarios": results,
        }

    def compare_retrained(
        self,
        series: pd.Series,
        factory: Callable[[], BaseForecaster],
        scenario: ScenarioConfig,
        horizon: int = 24,
    ) -> dict:
        """Compare forecasts after retraining on modified history."""

        baseline = factory().fit(series.copy()).forecast(horizon)

        modified = self.modify_history(series, scenario)

        result = factory().fit(modified).forecast(horizon)

        difference = np.asarray(result.predictions) - np.asarray(baseline.predictions)

        return {
            "mode": "retrained_historical_scenario",
            "scenario": scenario.model_dump(),
            "baseline": baseline.predictions,
            "predictions": result.predictions,
            "difference": difference.tolist(),
            "mean_change": float(difference.mean()),
        }
