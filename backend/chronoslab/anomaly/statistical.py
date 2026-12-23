"""Statistical anomaly detection algorithms."""

import numpy as np
import pandas as pd


def safe_deviation(
    deviations: np.ndarray,
    scale,
) -> np.ndarray:
    """Handle zero-dispersion distributions safely."""

    deviations = np.asarray(deviations, dtype=float)
    scale = np.broadcast_to(
        np.asarray(scale, dtype=float),
        deviations.shape,
    )

    result = np.divide(
        deviations,
        scale,
        out=np.zeros_like(deviations),
        where=scale > 1e-12,
    )

    zero_scale = (scale <= 1e-12) & (deviations > 1e-12)

    result[zero_scale] = np.inf

    return result


def normalize_scores(
    raw: np.ndarray,
    threshold: float,
) -> np.ndarray:
    """Map threshold-relative deviations to bounded scores."""

    raw = np.asarray(raw, dtype=float)

    return np.clip(
        np.nan_to_num(
            raw / (2 * threshold),
            nan=0.0,
            posinf=1.0,
            neginf=0.0,
        ),
        0,
        1,
    )


def zscore(
    values: np.ndarray,
    threshold: float = 3.0,
):
    """Detect deviations from the global mean."""

    deviations = np.abs(values - np.mean(values))

    raw = safe_deviation(
        deviations,
        np.std(values),
    )

    return (
        raw > threshold,
        normalize_scores(raw, threshold),
    )


def modified_zscore(
    values: np.ndarray,
    threshold: float = 3.5,
):
    """Robust detection using median absolute deviation."""

    median = np.median(values)
    deviations = np.abs(values - median)

    mad = np.median(deviations)

    raw = safe_deviation(
        0.67448975 * deviations,
        mad,
    )

    return (
        raw > threshold,
        normalize_scores(raw, threshold),
    )


def iqr_detection(
    values: np.ndarray,
    multiplier: float = 1.5,
):
    """Detect observations outside interquartile fences."""

    q1, q3 = np.quantile(values, [0.25, 0.75])

    iqr = q3 - q1

    lower = q1 - multiplier * iqr
    upper = q3 + multiplier * iqr

    labels = (values < lower) | (values > upper)

    distance = np.maximum(
        np.maximum(q1 - values, values - q3),
        0,
    )

    raw = safe_deviation(distance, iqr)

    return (
        labels,
        normalize_scores(raw, multiplier),
    )


def rolling_zscore(
    values: np.ndarray,
    window: int = 48,
    threshold: float = 3.0,
):
    """Compare observations with preceding windows only."""

    series = pd.Series(values)

    historical = series.shift(1)

    mean = historical.rolling(
        window,
        min_periods=window,
    ).mean()

    std = historical.rolling(
        window,
        min_periods=window,
    ).std(ddof=0)

    deviations = np.abs(series.to_numpy() - mean.to_numpy())

    raw = safe_deviation(
        deviations,
        std.to_numpy(),
    )

    valid = (mean.notna() & std.notna()).to_numpy()

    labels = (raw > threshold) & valid

    scores = normalize_scores(raw, threshold)
    scores[~valid] = 0.0

    return labels, scores, valid
