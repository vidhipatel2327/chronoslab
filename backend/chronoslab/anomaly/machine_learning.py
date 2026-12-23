"""Unsupervised machine learning anomaly detection."""

import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.neighbors import LocalOutlierFactor

from chronoslab.anomaly.schemas import AnomalyConfig


def bounded_scores(
    raw: np.ndarray,
    labels: np.ndarray,
) -> np.ndarray:
    """Normalize model scores relative to detection boundaries."""

    raw = np.asarray(raw, dtype=float)

    scores = np.zeros_like(raw)

    normal = ~labels

    if normal.any():
        values = raw[normal]
        span = np.ptp(values)

        if span > 0:
            scores[normal] = 0.49 * (values - values.min()) / span

    if labels.any():
        values = raw[labels]
        span = np.ptp(values)

        if span > 0:
            scores[labels] = 0.5 + 0.5 * (values - values.min()) / span
        else:
            scores[labels] = 0.5

    return np.clip(scores, 0, 1)


def isolation_forest(
    values: np.ndarray,
    config: AnomalyConfig,
):
    """Detect isolated observations using randomized trees."""

    features = values.reshape(-1, 1)

    model = IsolationForest(
        n_estimators=config.n_estimators,
        contamination=config.contamination,
        random_state=config.random_seed,
        n_jobs=1,
    )

    labels = model.fit_predict(features) == -1

    raw = -model.decision_function(features)

    return labels, bounded_scores(raw, labels)


def local_outlier_factor(
    values: np.ndarray,
    config: AnomalyConfig,
):
    """Detect observations with unusually low local density."""

    features = values.reshape(-1, 1)

    model = LocalOutlierFactor(
        n_neighbors=min(
            config.n_neighbors,
            len(values) - 1,
        ),
        contamination=config.contamination,
    )

    labels = model.fit_predict(features) == -1

    raw = -model.negative_outlier_factor_

    return labels, bounded_scores(raw, labels)
