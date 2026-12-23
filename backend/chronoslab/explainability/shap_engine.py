"""SHAP-based explanations for trained regression models."""

import numpy as np
import pandas as pd
import shap

from chronoslab.core.exceptions import ModelTrainingError
from chronoslab.explainability.schemas import (
    ExplanationConfig,
    FeatureContribution,
    LocalExplanation,
)
from chronoslab.ml.forecaster import MLForecaster


class SHAPExplainer:
    """Explain predictions using model-agnostic SHAP."""

    def __init__(
        self,
        config: ExplanationConfig | None = None,
    ):
        self.config = config or ExplanationConfig()

    def prepare_features(
        self,
        forecaster: MLForecaster,
    ) -> pd.DataFrame:
        """Reconstruct processed historical model inputs."""

        if not forecaster.fitted or forecaster.model is None:
            raise ModelTrainingError("Train the model before explaining predictions.")

        if forecaster.history is None:
            raise ModelTrainingError("Training history is unavailable.")

        frame = forecaster.history.to_frame(name=forecaster.TARGET)

        features = forecaster.engineer.transform(
            frame,
            forecaster.TARGET,
        )

        features = features.iloc[forecaster._warmup() :]

        return forecaster.preprocessor.transform(features)

    def explain(
        self,
        forecaster: MLForecaster,
        features: pd.DataFrame | None = None,
    ) -> dict:
        """Calculate local and global SHAP explanations."""

        training = self.prepare_features(forecaster)

        background = training.sample(
            n=min(
                len(training),
                self.config.background_size,
            ),
            random_state=self.config.random_seed,
        )

        if features is None:
            samples = training.tail(self.config.sample_size)
        else:
            if list(features.columns) != list(training.columns):
                raise ModelTrainingError("Explanation feature columns do not match.")

            samples = features.tail(self.config.sample_size)

        if samples.empty:
            raise ModelTrainingError("No observations available for explanation.")

        if not np.isfinite(samples.to_numpy(dtype=float)).all():
            raise ModelTrainingError("Explanation features must be finite.")

        columns = list(training.columns)

        def predict(values):
            frame = pd.DataFrame(
                values,
                columns=columns,
            )

            return forecaster.model.predict(frame)

        masker = shap.maskers.Independent(
            background,
            max_samples=len(background),
        )

        explainer = shap.Explainer(
            predict,
            masker,
            algorithm="permutation",
            seed=self.config.random_seed,
        )

        explanation = explainer(
            samples,
            max_evals=2 * len(columns) + 1,
            silent=True,
        )

        values = np.asarray(
            explanation.values,
            dtype=float,
        )

        base_values = np.asarray(
            explanation.base_values,
            dtype=float,
        ).reshape(-1)

        predictions = np.asarray(
            predict(samples.to_numpy()),
            dtype=float,
        )

        local = []

        for index in range(len(samples)):
            contributions = [
                FeatureContribution(
                    feature=name,
                    value=float(samples.iloc[index, position]),
                    contribution=float(values[index, position]),
                )
                for position, name in enumerate(columns)
            ]

            contributions.sort(
                key=lambda item: abs(item.contribution),
                reverse=True,
            )

            reconstructed = base_values[index] + values[index].sum()

            local.append(
                LocalExplanation(
                    prediction=float(predictions[index]),
                    base_value=float(base_values[index]),
                    contributions=contributions,
                    reconstruction_error=float(abs(predictions[index] - reconstructed)),
                    method="SHAP permutation",
                ).model_dump()
            )

        importance = np.mean(
            np.abs(values),
            axis=0,
        )

        global_importance = sorted(
            [
                {
                    "feature": name,
                    "mean_absolute_shap": float(value),
                }
                for name, value in zip(columns, importance, strict=True)
            ],
            key=lambda item: item["mean_absolute_shap"],
            reverse=True,
        )

        return {
            "model": forecaster.model_name,
            "method": "SHAP permutation",
            "samples": len(samples),
            "background_samples": len(background),
            "feature_count": len(columns),
            "feature_space": "preprocessed",
            "global_importance": global_importance,
            "local_explanations": local,
            "maximum_reconstruction_error": max(item["reconstruction_error"] for item in local),
        }
