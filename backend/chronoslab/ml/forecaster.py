"""Recursive multi-step machine learning forecasting."""

import numpy as np
import pandas as pd

from chronoslab.core.exceptions import ForecastingError
from chronoslab.features.engine import FeatureEngineer
from chronoslab.forecasting.base import BaseForecaster
from chronoslab.forecasting.schemas import ForecastConfig
from chronoslab.ml.factory import create_regressor
from chronoslab.ml.schemas import MLModelConfig
from chronoslab.preprocessing.pipeline import NumericPreprocessor


class MLForecaster(BaseForecaster):
    """Train regressors using causal time-series features."""

    TARGET = "target"

    def __init__(
        self,
        model_config: MLModelConfig | None = None,
        config: ForecastConfig | None = None,
    ) -> None:
        super().__init__(config)

        self.model_config = model_config or MLModelConfig()

        self.model_name = self.model_config.model

        self.engineer = FeatureEngineer(self.model_config.feature_config)

        self.preprocessor = NumericPreprocessor(self.model_config.preprocessing)

        self.model = None
        self.feature_names: list[str] = []
        self.training_rows = 0

    def _warmup(self) -> int:
        config = self.model_config.feature_config

        return max([2] + config.lags + config.rolling_windows)

    def _fit(self, values: np.ndarray) -> None:
        if self.history is None:
            raise ForecastingError("Training history is unavailable.")

        frame = pd.DataFrame(
            {self.TARGET: values},
            index=self.history.index,
        )

        features = self.engineer.transform(frame, self.TARGET)

        warmup = self._warmup()

        features = features.iloc[warmup:].copy()
        target = values[warmup:]

        if len(features) < 30:
            raise ForecastingError("Insufficient training observations after feature warm-up.")

        # Exclude features that are entirely missing
        # in the training period.
        self.feature_names = [
            column for column in features.columns if features[column].notna().any()
        ]

        if not self.feature_names:
            raise ForecastingError("No usable training features.")

        x_train = self.preprocessor.fit_transform(
            features,
            columns=self.feature_names,
        )

        self.model = create_regressor(self.model_config)

        self.model.fit(x_train, target)

        self.training_rows = len(x_train)

    def _predict(self, horizon: int) -> np.ndarray:
        if self.model is None or self.history is None:
            raise ForecastingError("Machine learning model is not trained.")

        history = self.history.copy()
        predictions = []

        for _ in range(horizon):
            if isinstance(history.index, pd.DatetimeIndex):
                next_index = history.index[-1] + self.frequency

                future_index = pd.DatetimeIndex([next_index])
            else:
                future_index = pd.Index([len(history)])

                history = history.reset_index(drop=True)

            extended = pd.concat(
                [
                    history,
                    pd.Series(
                        [np.nan],
                        index=future_index,
                        dtype=float,
                    ),
                ]
            )

            frame = extended.to_frame(name=self.TARGET)

            features = self.engineer.transform(frame, self.TARGET)

            next_features = features.iloc[[-1]]

            processed = self.preprocessor.transform(next_features)

            prediction = float(self.model.predict(processed)[0])

            if not np.isfinite(prediction):
                raise ForecastingError("Model produced a non-finite prediction.")

            predictions.append(prediction)

            extended.iloc[-1] = prediction
            history = extended

        return np.asarray(predictions)

    def feature_importance(
        self,
    ) -> list[dict[str, float | str]]:
        """Return supported model importance measurements."""

        if not self.fitted or self.model is None:
            raise ForecastingError("Train the model before inspecting features.")

        names = list(self.feature_names)

        if self.model_config.preprocessing.add_missing_indicators:
            names += [f"{name}__missing" for name in self.feature_names]

        if hasattr(self.model, "feature_importances_"):
            importance = np.asarray(self.model.feature_importances_)

            method = "model_feature_importance"

        elif hasattr(self.model, "coef_"):
            importance = np.abs(np.asarray(self.model.coef_)).ravel()

            method = "absolute_coefficient"

        else:
            return []

        total = float(importance.sum())

        if total > 0:
            importance = importance / total

        result = [
            {
                "feature": name,
                "importance": float(value),
                "method": method,
            }
            for name, value in zip(names, importance, strict=True)
        ]

        return sorted(
            result,
            key=lambda item: float(item["importance"]),
            reverse=True,
        )
