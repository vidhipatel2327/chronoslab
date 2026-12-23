"""Chronological hyperparameter optimization."""

from itertools import product
from time import perf_counter
from typing import Any

import numpy as np
import pandas as pd

from chronoslab.core.exceptions import ModelTrainingError
from chronoslab.evaluation.metrics import forecast_metrics
from chronoslab.forecasting.schemas import ForecastConfig
from chronoslab.ml.forecaster import MLForecaster
from chronoslab.ml.schemas import (
    MLModelConfig,
    OptimizationConfig,
)


class HyperparameterOptimizer:
    """Evaluate configurations with expanding-window validation."""

    def search(
        self,
        series: pd.Series,
        base_config: MLModelConfig,
        parameter_grid: dict[str, list[Any]],
        config: OptimizationConfig | None = None,
    ) -> dict[str, Any]:
        """Find the configuration with the lowest validation RMSE."""

        config = config or OptimizationConfig()

        if not parameter_grid:
            raise ModelTrainingError("Parameter grid cannot be empty.")

        allowed = {
            "alpha",
            "n_estimators",
            "max_depth",
            "learning_rate",
            "min_samples_leaf",
        }

        if set(parameter_grid) - allowed:
            raise ModelTrainingError("Unsupported optimization parameters.")

        if any(not values for values in parameter_grid.values()):
            raise ModelTrainingError("Parameter choices cannot be empty.")

        keys = list(parameter_grid)

        combination_count = 1

        for values in parameter_grid.values():
            combination_count *= len(values)

        if combination_count > 10000:
            raise ModelTrainingError("Parameter grid is too large.")

        combinations = list(product(*(parameter_grid[key] for key in keys)))

        rng = np.random.default_rng(config.random_seed)

        if len(combinations) > config.max_trials:
            selected = rng.choice(
                len(combinations),
                size=config.max_trials,
                replace=False,
            )

            combinations = [combinations[index] for index in selected]

        first_end = len(series) - config.folds * config.horizon

        warmup = max(
            [2] + base_config.feature_config.lags + base_config.feature_config.rolling_windows
        )

        if first_end < warmup + 30:
            raise ModelTrainingError("Insufficient observations for optimization.")

        trials = []
        started = perf_counter()

        for combination in combinations:
            parameters = dict(zip(keys, combination, strict=True))

            fold_scores = []
            trial_started = perf_counter()

            try:
                model_config = MLModelConfig.model_validate(
                    {
                        **base_config.model_dump(),
                        **parameters,
                    }
                )

                for fold in range(config.folds):
                    end = first_end + fold * config.horizon

                    train = series.iloc[:end].copy()

                    actual = series.iloc[end : end + config.horizon]

                    train = train.ffill().fillna(train.median())

                    model = MLForecaster(
                        model_config,
                        ForecastConfig(horizon=config.horizon),
                    ).fit(train)

                    prediction = np.asarray(model.forecast().predictions)

                    valid = np.isfinite(actual.to_numpy(dtype=float))

                    metrics = forecast_metrics(
                        actual.to_numpy()[valid],
                        prediction[valid],
                    )

                    fold_scores.append(metrics["rmse"])

                trials.append(
                    {
                        "parameters": parameters,
                        "status": "completed",
                        "fold_rmse": fold_scores,
                        "mean_rmse": float(np.mean(fold_scores)),
                        "std_rmse": float(np.std(fold_scores)),
                        "seconds": (perf_counter() - trial_started),
                    }
                )

            except Exception as exc:
                trials.append(
                    {
                        "parameters": parameters,
                        "status": "failed",
                        "error": str(exc),
                        "mean_rmse": None,
                    }
                )

        successful = sorted(
            [trial for trial in trials if trial["status"] == "completed"],
            key=lambda trial: trial["mean_rmse"],
        )

        if not successful:
            raise ModelTrainingError(f"All optimization trials failed: {trials}")

        return {
            "model": base_config.model,
            "best_parameters": (successful[0]["parameters"]),
            "best_rmse": successful[0]["mean_rmse"],
            "completed_trials": len(successful),
            "total_trials": len(trials),
            "folds": config.folds,
            "horizon": config.horizon,
            "total_seconds": perf_counter() - started,
            "trials": trials,
        }
