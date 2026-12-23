"""Permutation-based model feature importance."""

import numpy as np
import pandas as pd
from sklearn.inspection import permutation_importance

from chronoslab.core.exceptions import ModelTrainingError
from chronoslab.explainability.schemas import ExplanationConfig
from chronoslab.ml.forecaster import MLForecaster


class PermutationAnalyzer:
    """Measure model sensitivity to feature perturbations."""

    def __init__(
        self,
        config: ExplanationConfig | None = None,
    ):
        self.config = config or ExplanationConfig()

    def analyze(
        self,
        forecaster: MLForecaster,
        features: pd.DataFrame,
        actual,
    ) -> dict:
        """Evaluate importance on supplied processed observations."""

        if not forecaster.fitted or forecaster.model is None:
            raise ModelTrainingError("Train the model before analyzing importance.")

        actual = np.asarray(actual, dtype=float)

        if actual.ndim != 1 or len(features) != len(actual):
            raise ModelTrainingError("Feature and target dimensions do not match.")

        if len(actual) < 2:
            raise ModelTrainingError("At least two observations are required.")

        if not (np.isfinite(actual).all() and np.isfinite(features.to_numpy(dtype=float)).all()):
            raise ModelTrainingError("Importance analysis requires finite data.")

        expected = list(forecaster.model.feature_names_in_)

        if list(features.columns) != expected:
            raise ModelTrainingError("Feature columns do not match the trained model.")

        result = permutation_importance(
            forecaster.model,
            features,
            actual,
            scoring="neg_root_mean_squared_error",
            n_repeats=self.config.permutation_repeats,
            random_state=self.config.random_seed,
            n_jobs=1,
        )

        importance = [
            {
                "feature": name,
                "importance": float(mean),
                "standard_deviation": float(std),
            }
            for name, mean, std in zip(
                features.columns,
                result.importances_mean,
                result.importances_std,
                strict=True,
            )
        ]

        importance.sort(
            key=lambda item: item["importance"],
            reverse=True,
        )

        return {
            "model": forecaster.model_name,
            "method": "Permutation importance",
            "scoring": "RMSE increase",
            "observations": len(actual),
            "repeats": self.config.permutation_repeats,
            "importance": importance,
        }
