"""Benchmark neural forecasting models on a fixed holdout."""

import argparse
import json
from pathlib import Path

import numpy as np
from chronoslab.data.loader import DatasetLoader
from chronoslab.deep_learning.forecaster import (
    DeepLearningForecaster,
)
from chronoslab.deep_learning.schemas import DeepLearningConfig
from chronoslab.evaluation.metrics import forecast_metrics
from chronoslab.forecasting.baselines import SeasonalNaiveForecaster
from chronoslab.forecasting.schemas import ForecastConfig
from chronoslab.preprocessing.temporal import TemporalPreprocessor
from rich.console import Console
from rich.table import Table

ROOT = Path(__file__).resolve().parents[1]

console = Console(width=120)


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--device",
        choices=["auto", "cpu", "mps", "cuda"],
        default="cpu",
    )

    parser.add_argument(
        "--epochs",
        type=int,
        default=40,
    )

    args = parser.parse_args()

    df = DatasetLoader().load(ROOT / "data/samples/energy_consumption.csv")

    temporal = TemporalPreprocessor().prepare(df, "timestamp", frequency="h")

    series = temporal["energy_kwh"].tail(24 * 30)

    horizon = 48

    train = series.iloc[:-horizon].copy()
    test = series.iloc[-horizon:].copy()

    train = train.ffill().fillna(train.median())

    actual = test.to_numpy(dtype=float)
    valid = np.isfinite(actual)

    forecast_config = ForecastConfig(
        horizon=horizon,
        seasonal_period=24,
    )

    models = [SeasonalNaiveForecaster(forecast_config)]

    for name in ["lstm", "gru", "mlp"]:
        models.append(
            DeepLearningForecaster(
                DeepLearningConfig(
                    model=name,
                    lookback=48,
                    hidden_size=64,
                    num_layers=2,
                    epochs=args.epochs,
                    batch_size=32,
                    patience=8,
                    device=args.device,
                ),
                forecast_config,
            )
        )

    results = []

    for model in models:
        console.print(
            f"Training {model.model_name}...",
            style="cyan",
        )

        try:
            model.fit(train)

            result = model.forecast()

            predictions = np.asarray(result.predictions)

            metrics = forecast_metrics(
                actual[valid],
                predictions[valid],
                training=train.to_numpy(),
                seasonal_period=24,
            )

            entry = {
                "model": model.model_name,
                "metrics": metrics,
                "training_seconds": (result.training_seconds),
                "prediction_seconds": (result.prediction_seconds),
                "metadata": result.metadata,
                "predictions": result.predictions,
                "timestamps": result.timestamps,
            }

            if isinstance(model, DeepLearningForecaster):
                entry["training_summary"] = model.training_summary()

                console.print(
                    f"Device: {model.device} | "
                    f"Parameters: {model.parameter_count:,} | "
                    f"Best epoch: {model.best_epoch}"
                )

            results.append(entry)

        except Exception as exc:
            console.print(f"[red]{model.model_name}: {exc}[/red]")

    results.sort(key=lambda item: item["metrics"]["rmse"])

    table = Table(title="ChronosLab Deep Learning Leaderboard")

    for name in [
        "Rank",
        "Model",
        "MAE",
        "RMSE",
        "SMAPE",
        "MASE",
        "Training",
        "Device",
    ]:
        table.add_column(name)

    for rank, entry in enumerate(results, start=1):
        metrics = entry["metrics"]
        mase = metrics["mase"]

        table.add_row(
            str(rank),
            entry["model"],
            f"{metrics['mae']:.3f}",
            f"{metrics['rmse']:.3f}",
            f"{metrics['smape']:.2f}%",
            f"{mase:.3f}" if mase is not None else "N/A",
            f"{entry['training_seconds']:.3f}s",
            entry["metadata"].get("device", "CPU"),
        )

    console.print(table)

    if results:
        console.print(
            f"Best holdout model: {results[0]['model']}",
            style="bold green",
        )

    output = ROOT / "artifacts" / "deep_learning_benchmark.json"

    output.parent.mkdir(parents=True, exist_ok=True)

    output.write_text(
        json.dumps(
            {
                "dataset": "Synthetic Energy Consumption",
                "training_observations": len(train),
                "forecast_horizon": horizon,
                "evaluated_observations": int(valid.sum()),
                "results": results,
            },
            indent=2,
            allow_nan=False,
        )
    )

    console.print(f"Results saved to: {output}")
    console.print(f"Successful models: {len(results)}/4")


if __name__ == "__main__":
    main()
