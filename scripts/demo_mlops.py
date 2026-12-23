"""Demonstrate persistent experiments and model restoration."""

from pathlib import Path

import numpy as np
from chronoslab.data.loader import DatasetLoader
from chronoslab.database.session import Database
from chronoslab.experiments.manager import ExperimentManager
from chronoslab.forecasting.baselines import SeasonalNaiveForecaster
from chronoslab.ml.forecaster import MLForecaster
from chronoslab.ml.schemas import MLModelConfig
from chronoslab.preprocessing.temporal import TemporalPreprocessor
from chronoslab.registry.manager import ModelRegistry
from chronoslab.services.experiment_runner import ExperimentRunner
from rich.console import Console
from rich.table import Table

ROOT = Path(__file__).resolve().parents[1]

console = Console(width=110)


def main():
    database = Database(ROOT / "artifacts" / "chronoslab.db")

    experiments = ExperimentManager(database)

    registry = ModelRegistry(
        database,
        ROOT / "models",
    )

    runner = ExperimentRunner(
        experiments,
        registry,
    )

    df = DatasetLoader().load(ROOT / "data/samples/energy_consumption.csv")

    df = TemporalPreprocessor().prepare(
        df,
        "timestamp",
        frequency="h",
    )

    series = df["energy_kwh"].tail(24 * 30)

    factories = {
        "Energy Seasonal Baseline": SeasonalNaiveForecaster,
        "Energy Ridge": lambda: MLForecaster(MLModelConfig(model="ridge", alpha=0.1)),
        "Energy Extra Trees": lambda: MLForecaster(
            MLModelConfig(
                model="extra_trees",
                n_estimators=100,
            )
        ),
    }

    experiment_ids = []

    try:
        for name, factory in factories.items():
            console.print(f"Running {name}...")

            result = runner.run(
                name=name,
                dataset_name="Synthetic Energy",
                series=series,
                factory=factory,
                horizon=48,
                seasonal_period=24,
            )

            experiment_ids.append(result["experiment"]["id"])

            registered = result["registered_model"]

            restored = registry.load(
                registered["id"],
                trusted=True,
            )

            original = result["forecast"]["predictions"]

            restored_predictions = restored.forecast(48).predictions

            np.testing.assert_allclose(
                original,
                restored_predictions,
            )

            console.print(f"Registered version: {registered['version']}")

            console.print(f"Artifact bytes: {registered['artifact_bytes']:,}")

            console.print(f"Integrity verified: {registry.verify(registered['id'])}")

            console.print("[green]Model restoration verified[/green]")

        table = Table(title="ChronosLab Persistent Experiments")

        for column in [
            "Experiment",
            "Model",
            "RMSE",
            "Duration",
        ]:
            table.add_column(column)

        for item in experiments.compare(experiment_ids):
            table.add_row(
                item["name"],
                item["model"],
                f"{item['value']:.3f}",
                f"{item['duration_seconds']:.3f}s",
            )

        console.print(table)

        table = Table(title="ChronosLab Model Registry")

        for column in [
            "Name",
            "Version",
            "Type",
            "Status",
            "Artifact Size",
        ]:
            table.add_column(column)

        for item in registry.list():
            table.add_row(
                item.name,
                str(item.version),
                item.model_type,
                item.status,
                f"{item.artifact_bytes:,} bytes",
            )

        console.print(table)

        console.print(f"Persistent experiments: {len(experiments.list())}")

        console.print(f"Registered models: {len(registry.list())}")

        console.print(f"Database: {database.path}")

    finally:
        database.close()


if __name__ == "__main__":
    main()
