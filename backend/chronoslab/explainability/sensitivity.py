"""Systematic forecasting sensitivity analysis."""

import numpy as np

from chronoslab.core.exceptions import ForecastingError
from chronoslab.explainability.scenarios import ScenarioSimulator
from chronoslab.explainability.schemas import ScenarioConfig
from chronoslab.ml.forecaster import MLForecaster


class SensitivityAnalyzer:
    """Measure forecast responses to historical perturbations."""

    def analyze(
        self,
        forecaster: MLForecaster,
        magnitudes: list[float] | None = None,
        affected_observations: int = 24,
        horizon: int = 24,
    ) -> dict:
        """Evaluate percentage-based historical changes."""

        if magnitudes is None:
            magnitudes = [-20, -10, -5, 0, 5, 10, 20]

        if not magnitudes or len(magnitudes) > 100:
            raise ForecastingError("Provide between 1 and 100 perturbations.")

        if not np.isfinite(magnitudes).all():
            raise ForecastingError("Perturbations must be finite.")

        scenarios = [
            ScenarioConfig(
                name=f"{magnitude:+g}%",
                operation="percentage",
                magnitude=magnitude,
                affected_observations=affected_observations,
            )
            for magnitude in sorted(set(magnitudes))
        ]

        result = ScenarioSimulator().compare(
            forecaster,
            scenarios,
            horizon,
        )

        return {
            "model": forecaster.model_name,
            "horizon": horizon,
            "affected_observations": affected_observations,
            "baseline_mean": float(np.mean(result["baseline"])),
            "sensitivity": [
                {
                    "input_change_percentage": item["scenario"]["magnitude"],
                    "forecast_mean": item["mean_prediction"],
                    "forecast_change": item["mean_change"],
                    "forecast_change_percentage": item["percentage_change"],
                }
                for item in result["scenarios"]
            ],
        }
