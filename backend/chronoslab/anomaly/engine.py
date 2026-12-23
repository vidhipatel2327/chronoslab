"""Unified anomaly detection and ensemble intelligence."""

from time import perf_counter

import numpy as np
import pandas as pd

from chronoslab.anomaly.changepoint import cusum_detection
from chronoslab.anomaly.machine_learning import (
    isolation_forest,
    local_outlier_factor,
)
from chronoslab.anomaly.schemas import (
    AnomalyConfig,
    AnomalyPoint,
    AnomalyResult,
)
from chronoslab.anomaly.statistical import (
    iqr_detection,
    modified_zscore,
    rolling_zscore,
    zscore,
)
from chronoslab.core.exceptions import DataValidationError


class AnomalyDetector:
    """Detect unusual observations using configurable algorithms."""

    def __init__(
        self,
        config: AnomalyConfig | None = None,
    ) -> None:
        self.config = config or AnomalyConfig()

    def _run_method(
        self,
        values: np.ndarray,
        method: str,
    ):
        config = self.config

        valid = np.ones(len(values), dtype=bool)

        if method == "zscore":
            labels, scores = zscore(values, config.threshold)

        elif method == "modified_zscore":
            labels, scores = modified_zscore(values, config.threshold)

        elif method == "iqr":
            labels, scores = iqr_detection(values, config.iqr_multiplier)

        elif method == "rolling_zscore":
            if len(values) <= config.rolling_window:
                raise DataValidationError("Insufficient rolling history.")

            return rolling_zscore(
                values,
                config.rolling_window,
                config.threshold,
            )

        elif method == "isolation_forest":
            labels, scores = isolation_forest(values, config)

        elif method == "local_outlier_factor":
            labels, scores = local_outlier_factor(values, config)

        elif method == "cusum":
            return cusum_detection(
                values,
                config.rolling_window,
                config.cusum_drift,
                config.cusum_threshold,
            )

        else:
            raise DataValidationError(f"Unsupported detection method: {method}")

        return labels, scores, valid

    @staticmethod
    def severity(score: float) -> str:
        """Translate normalized scores into severity levels."""

        if score >= 0.9:
            return "critical"

        if score >= 0.75:
            return "high"

        if score >= 0.5:
            return "medium"

        return "low"

    def detect(
        self,
        series: pd.Series,
    ) -> AnomalyResult:
        """Generate standardized anomaly detection results."""

        started = perf_counter()

        if len(series) < 10:
            raise DataValidationError("At least ten observations are required.")

        if not series.index.is_monotonic_increasing:
            raise DataValidationError("Observations must be sorted.")

        if series.index.has_duplicates:
            raise DataValidationError("Observation index must be unique.")

        values = pd.to_numeric(
            series,
            errors="coerce",
        ).to_numpy(dtype=float)

        if not np.isfinite(values).all():
            raise DataValidationError(
                "Resolve missing and non-finite values before anomaly detection."
            )

        method = self.config.method

        methods = self.config.ensemble_methods if method == "ensemble" else [method]

        outputs = {name: self._run_method(values, name) for name in methods}

        if method == "ensemble":
            votes = np.sum(
                [result[0] & result[2] for result in outputs.values()],
                axis=0,
            )

            available = np.sum(
                [result[2] for result in outputs.values()],
                axis=0,
            )

            valid = available >= self.config.minimum_votes

            labels = (votes >= self.config.minimum_votes) & valid

            scores = np.divide(
                votes,
                available,
                out=np.zeros(len(values)),
                where=available > 0,
            )

            scores[~valid] = 0.0

        else:
            labels, scores, valid = outputs[method]

        points = []

        for position in np.flatnonzero(labels):
            score = float(scores[position])

            detected_by = [name for name, result in outputs.items() if result[0][position]]

            points.append(
                AnomalyPoint(
                    position=int(position),
                    timestamp=str(series.index[position]),
                    value=float(values[position]),
                    score=score,
                    severity=self.severity(score),
                    methods=detected_by,
                )
            )

        evaluated = int(valid.sum())
        count = int(labels.sum())

        return AnomalyResult(
            method=method,
            observations=len(values),
            evaluated_observations=evaluated,
            anomaly_count=count,
            anomaly_percentage=(count / evaluated * 100 if evaluated else 0.0),
            labels=labels.tolist(),
            scores=scores.tolist(),
            valid_mask=valid.tolist(),
            anomalies=points,
            execution_seconds=(perf_counter() - started),
            metadata={
                "methods": methods,
                "detection_counts": {
                    name: int(result[0].sum()) for name, result in outputs.items()
                },
                "analysis_mode": "retrospective",
            },
        )
