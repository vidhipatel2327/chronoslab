"""Multi-model chronological forecasting benchmark."""

import argparse
import json
from pathlib import Path

from chronoslab.data.loader import DatasetLoader
from chronoslab.deep_learning.forecaster import (
    DeepLearningForecaster,
)
from chronoslab.deep_learning.schemas import DeepLearningConfig
from chronoslab.evaluation.comparison import ModelComparator
from chronoslab.evaluation.schemas import BacktestConfig
from chronoslab.forecasting.factory import create_forecaster
from chronoslab.forecasting.schemas import (
    ForecastConfig,
    StatisticalModelConfig,
)
from chronoslab.ml.forecaster import MLForecaster
from chronoslab.ml.schemas import MLModelConfig
from chronoslab.preprocessing.temporal import TemporalPreprocessor
from rich.console import Console
from rich.table import Table

ROOT = Path(__file__).resolve().parents[1]

console = Console(width=120)


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--mode",
        choices=["expanding", "sliding"],
        default="expanding",
    )

    parser.add_argument(
        "--include-neural",
        action="store_true",
    )

    parser.add_argument(
        "--device",
        choices=["cpu", "mps", "auto"],
        default="cpu",
    )

    args = parser.parse_args()

    df = DatasetLoader().load(ROOT / "data/samples/energy_consumption.csv")

    temporal = TemporalPreprocessor().prepare(
        df,
        "timestamp",
        frequency="h",
    )

    # Use 60 days preceding the final 48-hour holdout.
    series = temporal["energy_kwh"].iloc[:-48].tail(24 * 60)

    config = BacktestConfig(
        mode=args.mode,
        initial_train_size=24 * 28,
        horizon=48,
        step_size=24 * 7,
        max_folds=5,
        seasonal_period=24,
    )

    forecast_config = ForecastConfig(
        horizon=config.horizon,
        seasonal_period=24,
    )

    factories = {}

    for name in [
        "naive",
        "seasonal_naive",
        "drift",
        "holt_winters",
        "arima",
        "sarima",
    ]:
        factories[name] = lambda name=name: create_forecaster(
            StatisticalModelConfig(
                model=name,
                order=(1, 1, 1),
                seasonal_order=(1, 0, 0, 24),
            ),
            forecast_config,
        )

    for name in [
        "linear_regression",
        "ridge",
        "random_forest",
        "extra_trees",
        "gradient_boosting",
        "xgboost",
    ]:
        factories[name] = lambda name=name: MLForecaster(
            MLModelConfig(
                model=name,
                n_estimators=100,
                n_jobs=2,
            ),
            forecast_config,
        )

    if args.include_neural:
        for name in ["lstm", "gru", "mlp"]:
            factories[name] = lambda name=name: DeepLearningForecaster(
                DeepLearningConfig(
                    model=name,
                    epochs=20,
                    patience=5,
                    device=args.device,
                ),
                forecast_config,
            )

    def announce(name, factory):
        def wrapped():
            console.print(
                f"Training {name}...",
                style="cyan",
            )
            return factory()

        return wrapped

    factories = {name: announce(name, factory) for name, factory in factories.items()}

    result = ModelComparator().compare(
        series,
        factories,
        config,
        baseline="seasonal_naive",
    )

    table = Table(title="ChronosLab Multi-Window Backtesting Leaderboard")

    for name in [
        "Rank",
        "Model",
        "RMSE",
        "MAE",
        "SMAPE",
        "RMSE Std",
        "Skill",
        "Folds",
        "Train",
    ]:
        table.add_column(name)

    for entry in result["leaderboard"]:
        skill = entry["skill_score"]

        table.add_row(
            str(entry["rank"]),
            entry["model"],
            f"{entry['rmse']:.3f}",
            f"{entry['mae']:.3f}",
            f"{entry['smape']:.2f}%",
            f"{entry['rmse_stability']:.3f}",
            (f"{skill * 100:.2f}%" if skill is not None else "N/A"),
            str(entry["folds"]),
            f"{entry['training_seconds']:.2f}s",
        )

    console.print(table)

    console.print(f"Successful models: {result['successful_models']}")

    console.print(f"Failed models: {result['failed_models']}")

    console.print(f"Total seconds: {result['total_seconds']:.2f}")

    suffix = f"neural_{args.device}" if args.include_neural else "classical"

    output = ROOT / "artifacts" / f"backtest_{args.mode}_{suffix}.json"

    output.parent.mkdir(parents=True, exist_ok=True)

    output.write_text(
        json.dumps(
            result,
            indent=2,
            allow_nan=False,
        )
    )

    console.print(f"Results saved to: {output}")


if __name__ == "__main__":
    main()
