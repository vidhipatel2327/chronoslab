"""Forecast residual and uncertainty diagnostics."""

import numpy as np
from statsmodels.stats.diagnostic import acorr_ljungbox

from chronoslab.core.exceptions import EvaluationError


def residual_diagnostics(actual, predicted) -> dict:
    """Analyze forecasting errors and systematic bias."""

    actual = np.asarray(actual, dtype=float)
    predicted = np.asarray(predicted, dtype=float)

    if actual.ndim != 1 or actual.shape != predicted.shape or actual.size == 0:
        raise EvaluationError("Invalid residual arrays.")

    residuals = actual - predicted

    if not np.isfinite(residuals).all():
        raise EvaluationError("Residuals must be finite.")

    result = {
        "count": len(residuals),
        "mean": float(np.mean(residuals)),
        "median": float(np.median(residuals)),
        "standard_deviation": float(np.std(residuals)),
        "minimum": float(np.min(residuals)),
        "maximum": float(np.max(residuals)),
        "underprediction_rate": float(np.mean(residuals > 0)),
        "overprediction_rate": float(np.mean(residuals < 0)),
        "ljung_box": None,
    }

    if len(residuals) >= 20 and np.std(residuals) > 1e-12:
        lag = min(10, len(residuals) // 5)

        test = acorr_ljungbox(
            residuals,
            lags=[lag],
            return_df=True,
        )

        statistic = float(test["lb_stat"].iloc[0])

        p_value = float(test["lb_pvalue"].iloc[0])

        if np.isfinite(statistic) and np.isfinite(p_value):
            result["ljung_box"] = {
                "lag": lag,
                "statistic": statistic,
                "p_value": p_value,
                "reject_no_autocorrelation": (p_value < 0.05),
            }

    return result


def prediction_interval_metrics(
    actual,
    lower,
    upper,
    confidence_level: float = 0.95,
) -> dict:
    """Measure empirical coverage and interval quality."""

    actual = np.asarray(actual, dtype=float)
    lower = np.asarray(lower, dtype=float)
    upper = np.asarray(upper, dtype=float)

    if (
        actual.ndim != 1
        or actual.shape != lower.shape
        or actual.shape != upper.shape
        or actual.size == 0
    ):
        raise EvaluationError("Invalid prediction interval arrays.")

    if not 0 < confidence_level < 1:
        raise EvaluationError("Invalid confidence level.")

    if not (np.isfinite(actual).all() and np.isfinite(lower).all() and np.isfinite(upper).all()):
        raise EvaluationError("Interval values must be finite.")

    if np.any(lower > upper):
        raise EvaluationError("Lower bounds exceed upper bounds.")

    covered = (actual >= lower) & (actual <= upper)

    width = upper - lower

    alpha = 1 - confidence_level

    interval_score = (
        width
        + (2 / alpha) * np.maximum(lower - actual, 0)
        + (2 / alpha) * np.maximum(actual - upper, 0)
    )

    coverage = float(np.mean(covered))

    return {
        "nominal_coverage": confidence_level,
        "empirical_coverage": coverage,
        "coverage_error": (coverage - confidence_level),
        "mean_interval_width": float(np.mean(width)),
        "mean_interval_score": float(np.mean(interval_score)),
        "covered_observations": int(covered.sum()),
        "total_observations": len(actual),
    }


def baseline_skill_score(
    model_error: float,
    baseline_error: float,
) -> float | None:
    """Measure relative improvement over a baseline."""

    if not (np.isfinite(model_error) and np.isfinite(baseline_error)):
        raise EvaluationError("Errors must be finite.")

    if model_error < 0 or baseline_error < 0:
        raise EvaluationError("Errors cannot be negative.")

    if baseline_error == 0:
        return None

    return float(1 - model_error / baseline_error)
