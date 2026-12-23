"""Evaluation metrics for anomaly detection."""

import numpy as np
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)

from chronoslab.core.exceptions import EvaluationError


def anomaly_metrics(
    actual,
    predicted,
    scores=None,
    valid_mask=None,
) -> dict:
    """Evaluate anomaly labels and optional ranking scores."""

    actual = np.asarray(actual)
    predicted = np.asarray(predicted)

    if (
        actual.ndim != 1
        or predicted.ndim != 1
        or actual.shape != predicted.shape
        or actual.size == 0
    ):
        raise EvaluationError("Invalid anomaly evaluation arrays.")

    if not (np.isin(actual, [0, 1]).all() and np.isin(predicted, [0, 1]).all()):
        raise EvaluationError("Anomaly labels must be binary.")

    valid = np.ones(len(actual), dtype=bool)

    if valid_mask is not None:
        valid = np.asarray(valid_mask, dtype=bool)

        if valid.shape != actual.shape:
            raise EvaluationError("Invalid evaluation mask.")

    if not valid.any():
        raise EvaluationError("No observations available for evaluation.")

    if scores is not None:
        scores = np.asarray(scores, dtype=float)

        if scores.shape != actual.shape:
            raise EvaluationError("Invalid anomaly score dimensions.")

        if not np.isfinite(scores[valid]).all():
            raise EvaluationError("Anomaly scores must be finite.")

        scores = scores[valid]

    actual = actual[valid].astype(bool)
    predicted = predicted[valid].astype(bool)

    tn, fp, fn, tp = confusion_matrix(
        actual,
        predicted,
        labels=[False, True],
    ).ravel()

    result = {
        "precision": float(
            precision_score(
                actual,
                predicted,
                zero_division=0,
            )
        ),
        "recall": float(
            recall_score(
                actual,
                predicted,
                zero_division=0,
            )
        ),
        "f1": float(
            f1_score(
                actual,
                predicted,
                zero_division=0,
            )
        ),
        "true_positives": int(tp),
        "true_negatives": int(tn),
        "false_positives": int(fp),
        "false_negatives": int(fn),
        "evaluated_observations": len(actual),
        "roc_auc": None,
        "average_precision": None,
    }

    if scores is not None and len(np.unique(actual)) == 2:
        result["roc_auc"] = float(roc_auc_score(actual, scores))

        result["average_precision"] = float(average_precision_score(actual, scores))

    return result
