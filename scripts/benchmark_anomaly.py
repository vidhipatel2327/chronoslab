"""Benchmark anomaly detection on labeled synthetic data."""

import json
from pathlib import Path

import numpy as np
from chronoslab.anomaly.engine import AnomalyDetector
from chronoslab.anomaly.schemas import AnomalyConfig
from chronoslab.data.loader import DatasetLoader
from chronoslab.evaluation.anomaly_metrics import anomaly_metrics
from chronoslab.preprocessing.temporal import TemporalPreprocessor
from rich.console import Console
from rich.table import Table

ROOT = Path(__file__).resolve().parents[1]

console = Console(width=120)


def main():
    df = DatasetLoader().load(ROOT / "data/samples/energy_consumption.csv")

    df = TemporalPreprocessor().prepare(df, "timestamp", frequency="h")

    original = df["energy_kwh"]

    observed = original.notna().to_numpy()

    series = original.ffill()

    if series.isna().any():
        raise ValueError("Leading missing observations require resolution.")

    actual = df["is_anomaly"].to_numpy(dtype=bool)

    methods = [
        "zscore",
        "modified_zscore",
        "iqr",
        "rolling_zscore",
        "isolation_forest",
        "local_outlier_factor",
        "ensemble",
    ]

    results = []

    for method in methods:
        console.print(
            f"Evaluating {method}...",
            style="cyan",
        )

        detector = AnomalyDetector(
            AnomalyConfig(
                method=method,
                threshold=3.0,
                rolling_window=48,
                contamination=0.01,
            )
        )

        detection = detector.detect(series)

        valid = np.asarray(detection.valid_mask) & observed

        # Use a shared evaluation window.
        valid[:48] = False

        metrics = anomaly_metrics(
            actual,
            detection.labels,
            scores=detection.scores,
            valid_mask=valid,
        )

        results.append(
            {
                "method": method,
                "metrics": metrics,
                "seconds": (detection.execution_seconds),
            }
        )

    results.sort(
        key=lambda item: item["metrics"]["f1"],
        reverse=True,
    )

    table = Table(title="ChronosLab Anomaly Detection Leaderboard")

    for name in [
        "Rank",
        "Method",
        "Precision",
        "Recall",
        "F1",
        "TP",
        "FP",
        "FN",
        "Time",
    ]:
        table.add_column(name)

    for rank, entry in enumerate(results, start=1):
        metrics = entry["metrics"]

        table.add_row(
            str(rank),
            entry["method"],
            f"{metrics['precision']:.3f}",
            f"{metrics['recall']:.3f}",
            f"{metrics['f1']:.3f}",
            str(metrics["true_positives"]),
            str(metrics["false_positives"]),
            str(metrics["false_negatives"]),
            f"{entry['seconds']:.3f}s",
        )

    console.print(table)

    console.print(
        f"Best F1 model: {results[0]['method']}",
        style="bold green",
    )

    console.print(f"Dataset observations: {len(series):,}")

    console.print(f"Known anomalies: {actual.sum()}")

    output = ROOT / "artifacts" / "anomaly_benchmark.json"

    output.parent.mkdir(parents=True, exist_ok=True)

    output.write_text(
        json.dumps(
            {
                "dataset": "Synthetic Energy Consumption",
                "analysis_mode": "retrospective",
                "observations": len(series),
                "known_anomalies": int(actual.sum()),
                "results": results,
            },
            indent=2,
            allow_nan=False,
        )
    )

    console.print(f"Results saved to: {output}")


if __name__ == "__main__":
    main()
