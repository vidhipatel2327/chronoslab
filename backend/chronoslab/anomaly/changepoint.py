"""Cumulative sum change-point detection."""

import numpy as np

from chronoslab.core.exceptions import DataValidationError


def cusum_detection(
    values: np.ndarray,
    reference_window: int = 48,
    drift: float = 0.5,
    threshold: float = 5.0,
):
    """Detect sustained deviations from a reference period."""

    if len(values) <= reference_window:
        raise DataValidationError("Insufficient observations for CUSUM.")

    reference = values[:reference_window]

    mean = float(np.mean(reference))
    std = float(np.std(reference))

    std = max(std, 1e-12)

    positive = 0.0
    negative = 0.0

    labels = np.zeros(len(values), dtype=bool)
    scores = np.zeros(len(values), dtype=float)
    valid = np.zeros(len(values), dtype=bool)

    for index in range(reference_window, len(values)):
        standardized = (values[index] - mean) / std

        positive = max(
            0.0,
            positive + standardized - drift,
        )

        negative = max(
            0.0,
            negative - standardized - drift,
        )

        magnitude = max(positive, negative)

        scores[index] = min(
            magnitude / (2 * threshold),
            1.0,
        )

        valid[index] = True

        if magnitude > threshold:
            labels[index] = True

            positive = 0.0
            negative = 0.0

    return labels, scores, valid
