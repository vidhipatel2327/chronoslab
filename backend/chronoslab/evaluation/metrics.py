"""Forecast accuracy and error measurement."""

import numpy as np

from chronoslab.core.exceptions import EvaluationError


def forecast_metrics(
    actual,
    predicted,
    training=None,
    seasonal_period: int = 1,
) -> dict[str, float | None]:
    """Calculate standardized forecasting error metrics."""

    actual = np.asarray(actual, dtype=float)
    predicted = np.asarray(predicted, dtype=float)

    if actual.ndim != 1 or predicted.ndim != 1:
        raise EvaluationError("Expected one-dimensional arrays.")

    if actual.shape != predicted.shape or actual.size == 0:
        raise EvaluationError("Actual and predicted arrays must have equal lengths.")

    if not (np.isfinite(actual).all() and np.isfinite(predicted).all()):
        raise EvaluationError("Metrics require finite observations.")

    errors = actual - predicted
    absolute_errors = np.abs(errors)

    mae = float(np.mean(absolute_errors))
    mse = float(np.mean(errors**2))
    rmse = float(np.sqrt(mse))

    nonzero = actual != 0

    mape = (
        float(np.mean(absolute_errors[nonzero] / np.abs(actual[nonzero])) * 100)
        if nonzero.any()
        else None
    )

    denominator = np.abs(actual) + np.abs(predicted)

    smape_values = np.divide(
        2 * absolute_errors,
        denominator,
        out=np.zeros_like(absolute_errors),
        where=denominator != 0,
    )

    smape = float(np.mean(smape_values) * 100)

    total_variance = np.sum((actual - np.mean(actual)) ** 2)

    r2 = float(1 - np.sum(errors**2) / total_variance) if total_variance > 0 else None

    mase = None

    if training is not None:
        history = np.asarray(training, dtype=float)

        if (
            history.ndim != 1
            or not np.isfinite(history).all()
            or seasonal_period < 1
            or len(history) <= seasonal_period
        ):
            raise EvaluationError("Invalid training data for MASE.")

        scale = np.mean(np.abs(history[seasonal_period:] - history[:-seasonal_period]))

        if scale > 0:
            mase = float(mae / scale)

    return {
        "mae": mae,
        "mse": mse,
        "rmse": rmse,
        "mape": mape,
        "smape": smape,
        "r2": r2,
        "mase": mase,
        "mean_error": float(np.mean(errors)),
    }
