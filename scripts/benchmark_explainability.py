"""Demonstrate model explanations and scenario intelligence."""

import json
from pathlib import Path

from chronoslab.data.loader import DatasetLoader
from chronoslab.explainability.importance import PermutationAnalyzer
from chronoslab.explainability.scenarios import ScenarioSimulator
from chronoslab.explainability.schemas import (
    ExplanationConfig,
    ScenarioConfig,
)
from chronoslab.explainability.sensitivity import SensitivityAnalyzer
from chronoslab.explainability.shap_engine import SHAPExplainer
from chronoslab.forecasting.schemas import ForecastConfig
from chronoslab.ml.forecaster import MLForecaster
from chronoslab.ml.schemas import MLModelConfig
from chronoslab.preprocessing.temporal import TemporalPreprocessor
from rich.console import Console
from rich.table import Table

ROOT = Path(__file__).resolve().parents[1]

console = Console(width=110)


def main():
    df = DatasetLoader().load(ROOT / "data/samples/energy_consumption.csv")

    temporal = TemporalPreprocessor().prepare(
        df,
        "timestamp",
        frequency="h",
    )

    series = temporal["energy_kwh"].tail(24 * 30)

    train = series.iloc[:-48].copy()
    train = train.ffill().fillna(train.median())

    console.print("Training Ridge forecasting model...")

    model = MLForecaster(
        MLModelConfig(
            model="ridge",
            alpha=0.1,
        ),
        ForecastConfig(horizon=48),
    ).fit(train)

    config = ExplanationConfig(
        background_size=24,
        sample_size=10,
        permutation_repeats=5,
    )

    console.print("Calculating SHAP explanations...")

    explainer = SHAPExplainer(config)
    explanations = explainer.explain(model)

    table = Table(title="ChronosLab Global SHAP Importance")

    table.add_column("Rank")
    table.add_column("Feature")
    table.add_column("Mean Absolute SHAP")

    for rank, item in enumerate(
        explanations["global_importance"][:15],
        start=1,
    ):
        table.add_row(
            str(rank),
            item["feature"],
            f"{item['mean_absolute_shap']:.6f}",
        )

    console.print(table)

    console.print(
        f"Maximum reconstruction error: {explanations['maximum_reconstruction_error']:.10f}"
    )

    features = explainer.prepare_features(model)

    # Historical in-sample diagnostic, not holdout importance.
    sample = features.tail(100)

    actual = model.history.loc[sample.index].to_numpy()

    permutation = PermutationAnalyzer(config).analyze(
        model,
        sample,
        actual,
    )

    scenarios = ScenarioSimulator().compare(
        model,
        [
            ScenarioConfig(
                name="Demand increase",
                magnitude=10,
            ),
            ScenarioConfig(
                name="Demand decrease",
                magnitude=-10,
            ),
            ScenarioConfig(
                name="Sudden spike",
                operation="absolute",
                magnitude=50,
                affected_observations=6,
            ),
        ],
        horizon=48,
    )

    table = Table(title="ChronosLab What-If Scenario Comparison")

    table.add_column("Scenario")
    table.add_column("Mean Prediction")
    table.add_column("Mean Change")
    table.add_column("Percentage Change")

    for item in scenarios["scenarios"]:
        percentage = item["percentage_change"]

        table.add_row(
            item["scenario"]["name"],
            f"{item['mean_prediction']:.3f}",
            f"{item['mean_change']:+.3f}",
            (f"{percentage:+.2f}%" if percentage is not None else "N/A"),
        )

    console.print(table)

    sensitivity = SensitivityAnalyzer().analyze(
        model,
        magnitudes=[-20, -10, -5, 0, 5, 10, 20],
        horizon=48,
    )

    table = Table(title="ChronosLab Sensitivity Analysis")

    table.add_column("Historical Change")
    table.add_column("Forecast Mean")
    table.add_column("Forecast Change")

    for item in sensitivity["sensitivity"]:
        table.add_row(
            f"{item['input_change_percentage']:+g}%",
            f"{item['forecast_mean']:.3f}",
            f"{item['forecast_change']:+.3f}",
        )

    console.print(table)

    output = ROOT / "artifacts" / "explainability_benchmark.json"

    output.parent.mkdir(parents=True, exist_ok=True)

    output.write_text(
        json.dumps(
            {
                "dataset": "Synthetic Energy Consumption",
                "explanation_scope": "historical_in_sample",
                "shap": explanations,
                "permutation": permutation,
                "scenarios": scenarios,
                "sensitivity": sensitivity,
            },
            indent=2,
            allow_nan=False,
        )
    )

    console.print(f"Results saved to: {output}")


if __name__ == "__main__":
    main()
