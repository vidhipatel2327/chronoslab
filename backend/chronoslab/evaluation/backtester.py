"""Unified chronological forecasting backtesting engine."""

from collections.abc import Callable
from time import perf_counter

import numpy as np
import pandas as pd

from chronoslab.core.exceptions import EvaluationError
from chronoslab.evaluation.diagnostics import (
    prediction_interval_metrics,
)
from chronoslab.evaluation.metrics import forecast_metrics
from chronoslab.evaluation.schemas import (
    BacktestConfig,
    BacktestFold,
    BacktestResult,
)
from chronoslab.evaluation.windows import generate_windows
from chronoslab.forecasting.base import BaseForecaster


class Backtester:
    """Evaluate models across chronological forecast origins."""

    def run(
        self,
        series: pd.Series,
        model_factory: Callable[[], BaseForecaster],
        config: BacktestConfig | None = None,
    ) -> BacktestResult:
        """Execute a reproducible historical backtest."""

        started = perf_counter()

        config = config or BacktestConfig()

        if not series.index.is_monotonic_increasing:
            raise EvaluationError("Observations must be sorted.")

        if series.index.has_duplicates:
            raise EvaluationError("Observation index must be unique.")

        if isinstance(series.index, pd.DatetimeIndex):
            with pd.option_context("future.infer_freq_returns_offset", True):
                frequency = pd.infer_freq(series.index)

            if frequency is None:
                raise EvaluationError("Backtesting requires regular intervals.")

        series = pd.to_numeric(
            series,
            errors="coerce",
        ).replace([np.inf, -np.inf], np.nan)

        windows = generate_windows(len(series), config)

        folds = []

        pooled_actual = []
        pooled_predicted = []

        model_name = None

        for window in windows:
            train = series.iloc[window.train_start : window.train_end].copy()

            test = series.iloc[window.test_start : window.test_end].copy()

            # Learn imputation values from this fold only.
            median = train.median()

            if not np.isfinite(median):
                raise EvaluationError(f"Fold {window.fold} has no valid training data.")

            train = train.ffill().fillna(median)

            # Instantiate a fresh model for every fold.
            model = model_factory()
            model.fit(train)

            result = model.forecast(config.horizon + config.gap)

            model_name = result.model_name

            predicted = np.asarray(
                result.predictions[config.gap :],
                dtype=float,
            )

            actual = test.to_numpy(dtype=float)

            valid = np.isfinite(actual)

            if not valid.any():
                raise EvaluationError(f"Fold {window.fold} has no observed targets.")

            metrics = forecast_metrics(
                actual[valid],
                predicted[valid],
                training=train.to_numpy(),
                seasonal_period=config.seasonal_period,
            )

            lower = None
            upper = None

            intervals = {}

            if result.lower_bound is not None and result.upper_bound is not None:
                lower = np.asarray(result.lower_bound[config.gap :])

                upper = np.asarray(result.upper_bound[config.gap :])

                intervals = prediction_interval_metrics(
                    actual[valid],
                    lower[valid],
                    upper[valid],
                    result.confidence_level or 0.95,
                )

            timestamps = [str(value) for value in test.index]

            if result.timestamps:
                forecast_index = pd.DatetimeIndex(pd.to_datetime(result.timestamps[config.gap :]))

                if not forecast_index.equals(test.index):
                    raise EvaluationError("Forecast timestamps are misaligned.")

            folds.append(
                BacktestFold(
                    fold=window.fold,
                    train_start=window.train_start,
                    train_end=window.train_end,
                    test_start=window.test_start,
                    test_end=window.test_end,
                    training_observations=len(train),
                    evaluated_observations=int(valid.sum()),
                    metrics=metrics,
                    actual=[float(value) if np.isfinite(value) else None for value in actual],
                    predicted=predicted.tolist(),
                    timestamps=timestamps,
                    lower_bound=(lower.tolist() if lower is not None else None),
                    upper_bound=(upper.tolist() if upper is not None else None),
                    training_seconds=result.training_seconds,
                    prediction_seconds=result.prediction_seconds,
                    interval_metrics=intervals,
                )
            )

            pooled_actual.extend(actual[valid])
            pooled_predicted.extend(predicted[valid])

        mean_metrics = {}
        std_metrics = {}

        for key in folds[0].metrics:
            values = [fold.metrics[key] for fold in folds if fold.metrics[key] is not None]

            mean_metrics[key] = float(np.mean(values)) if values else None

            std_metrics[key] = float(np.std(values)) if values else None

        horizon_metrics = []

        for step in range(config.horizon):
            actual_values = []
            predicted_values = []

            for fold in folds:
                actual_value = fold.actual[step]

                if actual_value is not None:
                    actual_values.append(actual_value)

                    predicted_values.append(fold.predicted[step])

            if actual_values:
                metrics = forecast_metrics(
                    actual_values,
                    predicted_values,
                )

                horizon_metrics.append(
                    {
                        "horizon": step + config.gap + 1,
                        "observations": len(actual_values),
                        "mae": metrics["mae"],
                        "rmse": metrics["rmse"],
                    }
                )

        return BacktestResult(
            model_name=model_name or "unknown",
            mode=config.mode,
            completed_folds=len(folds),
            total_predictions=len(pooled_actual),
            mean_metrics=mean_metrics,
            std_metrics=std_metrics,
            pooled_metrics=forecast_metrics(
                pooled_actual,
                pooled_predicted,
            ),
            horizon_metrics=horizon_metrics,
            folds=folds,
            total_training_seconds=sum(fold.training_seconds for fold in folds),
            total_prediction_seconds=sum(fold.prediction_seconds for fold in folds),
            total_seconds=perf_counter() - started,
        )
