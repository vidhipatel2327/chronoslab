"""Leakage-aware sliding-window sequence generation."""

import numpy as np

from chronoslab.core.exceptions import ModelTrainingError


def create_sequences(
    values: np.ndarray,
    lookback: int,
) -> tuple[np.ndarray, np.ndarray]:
    """Create historical windows and next-step targets."""

    values = np.asarray(values, dtype=np.float32)

    if values.ndim != 1:
        raise ModelTrainingError("Sequence generation requires one-dimensional data.")

    if lookback < 2:
        raise ModelTrainingError("Lookback must be at least two.")

    if len(values) <= lookback:
        raise ModelTrainingError("Insufficient observations for sequence generation.")

    if not np.isfinite(values).all():
        raise ModelTrainingError("Sequence values must be finite.")

    windows = np.lib.stride_tricks.sliding_window_view(
        values,
        lookback + 1,
    )

    x = windows[:, :-1].copy()
    y = windows[:, -1].copy()

    return x[..., np.newaxis], y
