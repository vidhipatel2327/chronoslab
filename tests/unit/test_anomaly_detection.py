"""Tests for anomaly detection and evaluation."""

import numpy as np
import pandas as pd
import pytest
from chronoslab.anomaly.engine import AnomalyDetector
from chronoslab.anomaly.schemas import AnomalyConfig
from chronoslab.core.exceptions import (
    DataValidationError,
    EvaluationError,
)
from chronoslab.evaluation.anomaly_metrics import anomaly_metrics

METHODS = [
    "zscore",
    "modified_zscore",
    "iqr",
    "rolling_zscore",
    "isolation_forest",
    "local_outlier_factor",
    "cusum",
    "ensemble",
]


@pytest.fixture
def series():
    rng = np.random.default_rng(42)

    values = rng.normal(100, 2, 300)

    values[[100, 150, 250]] = [180, 20, 190]

    return pd.Series(
        values,
        index=pd.date_range(
            "2025-01-01",
            periods=300,
            freq="h",
        ),
    )


@pytest.mark.parametrize("method", METHODS)
def test_detection_result(method, series):
    result = AnomalyDetector(
        AnomalyConfig(
            method=method,
            rolling_window=24,
            contamination=0.02,
        )
    ).detect(series)

    assert len(result.labels) == len(series)
    assert len(result.scores) == len(series)
    assert len(result.valid_mask) == len(series)

    assert result.anomaly_count == sum(result.labels)

    assert all(0 <= score <= 1 for score in result.scores)


@pytest.mark.parametrize(
    "method",
    [
        "zscore",
        "modified_zscore",
        "iqr",
        "isolation_forest",
        "ensemble",
    ],
)
def test_detect_extreme_observation(method, series):
    result = AnomalyDetector(
        AnomalyConfig(
            method=method,
            contamination=0.02,
        )
    ).detect(series)

    assert result.labels[100]


def test_constant_series():
    result = AnomalyDetector(AnomalyConfig(method="zscore")).detect(pd.Series([5.0] * 100))

    assert result.anomaly_count == 0


def test_zero_mad_with_outlier():
    series = pd.Series([5.0] * 99 + [100.0])

    result = AnomalyDetector(AnomalyConfig(method="modified_zscore")).detect(series)

    assert result.labels[-1]


def test_rolling_warmup(series):
    result = AnomalyDetector(
        AnomalyConfig(
            method="rolling_zscore",
            rolling_window=24,
        )
    ).detect(series)

    assert not any(result.valid_mask[:24])

    assert result.evaluated_observations == 276


def test_rolling_prefix_invariance(series):
    detector = AnomalyDetector(
        AnomalyConfig(
            method="rolling_zscore",
            rolling_window=24,
        )
    )

    full = detector.detect(series)

    prefix = detector.detect(series.iloc[:200])

    assert full.labels[:200] == prefix.labels

    np.testing.assert_allclose(
        full.scores[:200],
        prefix.scores,
    )


def test_change_point_detection():
    rng = np.random.default_rng(42)

    series = pd.Series(
        np.concatenate(
            [
                rng.normal(10, 0.5, 100),
                rng.normal(20, 0.5, 100),
            ]
        )
    )

    result = AnomalyDetector(
        AnomalyConfig(
            method="cusum",
            rolling_window=48,
        )
    ).detect(series)

    assert any(result.labels[100:110])


def test_missing_values_rejected(series):
    series.iloc[10] = np.nan

    with pytest.raises(DataValidationError):
        AnomalyDetector().detect(series)


def test_infinite_values_rejected(series):
    series.iloc[10] = np.inf

    with pytest.raises(DataValidationError):
        AnomalyDetector().detect(series)


def test_insufficient_observations():
    with pytest.raises(DataValidationError):
        AnomalyDetector().detect(pd.Series([1, 2, 3]))


def test_invalid_ensemble_configuration():
    with pytest.raises(ValueError):
        AnomalyConfig(
            ensemble_methods=["zscore"],
            minimum_votes=2,
        )


def test_duplicate_ensemble_methods():
    with pytest.raises(ValueError):
        AnomalyConfig(ensemble_methods=["zscore", "zscore"])


def test_result_serialization(series):
    result = AnomalyDetector().detect(series)

    assert "anomalies" in (result.model_dump_json())


def test_anomaly_positions(series):
    result = AnomalyDetector(AnomalyConfig(method="zscore")).detect(series)

    for point in result.anomalies:
        assert result.labels[point.position]
        assert point.value == series.iloc[point.position]


def test_repeatable_isolation_forest(series):
    detector = AnomalyDetector(AnomalyConfig(method="isolation_forest"))

    first = detector.detect(series)
    second = detector.detect(series)

    assert first.labels == second.labels

    np.testing.assert_allclose(first.scores, second.scores)


def test_perfect_anomaly_metrics():
    result = anomaly_metrics(
        [0, 0, 1, 1],
        [0, 0, 1, 1],
    )

    assert result["precision"] == 1
    assert result["recall"] == 1
    assert result["f1"] == 1


def test_known_anomaly_metrics():
    result = anomaly_metrics(
        [1, 1, 0, 0],
        [1, 0, 1, 0],
    )

    assert result["precision"] == 0.5
    assert result["recall"] == 0.5
    assert result["f1"] == 0.5


def test_anomaly_confusion_matrix():
    result = anomaly_metrics(
        [1, 1, 0, 0],
        [1, 0, 1, 0],
    )

    assert result["true_positives"] == 1
    assert result["true_negatives"] == 1
    assert result["false_positives"] == 1
    assert result["false_negatives"] == 1


def test_anomaly_ranking_metrics():
    result = anomaly_metrics(
        [0, 0, 1, 1],
        [0, 0, 1, 1],
        scores=[0.1, 0.2, 0.8, 0.9],
    )

    assert result["roc_auc"] == 1
    assert result["average_precision"] == 1


def test_evaluation_mask():
    result = anomaly_metrics(
        [1, 0, 1],
        [0, 0, 1],
        valid_mask=[False, True, True],
    )

    assert result["recall"] == 1
    assert result["evaluated_observations"] == 2


def test_invalid_metric_dimensions():
    with pytest.raises(EvaluationError):
        anomaly_metrics([0, 1], [1])


def test_nonbinary_labels():
    with pytest.raises(EvaluationError):
        anomaly_metrics([0, 2], [0, 1])


def test_no_predicted_anomalies():
    result = anomaly_metrics(
        [0, 1, 1],
        [0, 0, 0],
    )

    assert result["precision"] == 0
    assert result["recall"] == 0
    assert result["f1"] == 0
