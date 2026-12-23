"""Compare machine learning models against a seasonal baseline."""

from pathlib import Path

import numpy as np
from chronoslab.data.loader import DatasetLoader
from chronoslab.evaluation.metrics import forecast_metrics
from chronoslab.forecasting.baselines import SeasonalNaiveForecaster
from chronoslab.forecasting.schemas import ForecastConfig
from chronoslab.ml.forecaster import MLForecaster
from chronoslab.ml.schemas import MLModelConfig
from chronoslab.preprocessing.temporal import TemporalPreprocessor
from rich.console import Console
from rich.table import Table

ROOT = Path(__file__).resolve().parents[1]

console = Console(width=110)


def main() -> None:
    """Run a fixed-origin 48-hour forecasting experiment."""

    df = DatasetLoader().load(ROOT / "data/samples/energy_consumption.csv")

    temporal = TemporalPreprocessor().prepare(
        df,
        "timestamp",
        frequency="h",
    )

    # Use the same 30-day window as the statistical benchmark.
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

    for name in [
        "linear_regression",
        "ridge",
        "random_forest",
        "extra_trees",
        "gradient_boosting",
        "hist_gradient_boosting",
        "xgboost",
    ]:
        models.append(
            MLForecaster(
                MLModelConfig(
                    model=name,
                    n_estimators=100,
                    max_depth=6,
                    n_jobs=2,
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

            predicted = np.asarray(result.predictions)

            metrics = forecast_metrics(
                actual[valid],
                predicted[valid],
                training=train.to_numpy(),
                seasonal_period=24,
            )

            results.append(
                {
                    "model": model.model_name,
                    "metrics": metrics,
                    "training": result.training_seconds,
                    "prediction": result.prediction_seconds,
                }
            )

        except Exception as exc:
            console.print(f"[red]{model.model_name}: {exc}[/red]")

    results.sort(key=lambda item: item["metrics"]["rmse"])

    table = Table(title="ChronosLab Machine Learning Leaderboard")

    for column in [
        "Rank",
        "Model",
        "MAE",
        "RMSE",
        "SMAPE",
        "MASE",
        "Train",
        "Predict",
    ]:
        table.add_column(column)

    for rank, result in enumerate(results, start=1):
        metrics = result["metrics"]
        mase = metrics["mase"]

        table.add_row(
            str(rank),
            result["model"],
            f"{metrics['mae']:.3f}",
            f"{metrics['rmse']:.3f}",
            f"{metrics['smape']:.2f}%",
            f"{mase:.3f}" if mase is not None else "N/A",
            f"{result['training']:.3f}s",
            f"{result['prediction']:.3f}s",
        )

    console.print(table)

    if results:
        console.print(
            f"\nBest holdout model: {results[0]['model']}",
            style="bold green",
        )

    console.print(f"Training observations: {len(train)}")
    console.print(f"Forecast horizon: {horizon}")
    console.print(f"Evaluated observations: {valid.sum()}")
    console.print(f"Successful models: {len(results)}")


if __name__ == "__main__":
    main()
