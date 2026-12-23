"""Cross-model forecasting comparison."""

from collections.abc import Callable
from time import perf_counter

import pandas as pd

from chronoslab.core.exceptions import EvaluationError
from chronoslab.evaluation.backtester import Backtester
from chronoslab.evaluation.diagnostics import baseline_skill_score
from chronoslab.evaluation.schemas import BacktestConfig
from chronoslab.forecasting.base import BaseForecaster


class ModelComparator:
    """Compare forecasting models on identical evaluation windows."""

    def compare(
        self,
        series: pd.Series,
        factories: dict[str, Callable[[], BaseForecaster]],
        config: BacktestConfig | None = None,
        baseline: str | None = None,
    ) -> dict:
        """Generate ranked results and baseline skill scores."""

        if not factories:
            raise EvaluationError("At least one model is required.")

        if baseline is not None and baseline not in factories:
            raise EvaluationError("Baseline model is not registered.")

        config = config or BacktestConfig()

        started = perf_counter()

        results = {}
        failures = {}

        for name, factory in factories.items():
            try:
                result = Backtester().run(
                    series,
                    factory,
                    config,
                )

                results[name] = result

            except Exception as exc:
                failures[name] = str(exc)

        if not results:
            raise EvaluationError(f"All model evaluations failed: {failures}")

        baseline_error = None

        if baseline in results:
            baseline_error = results[baseline].pooled_metrics["rmse"]

        leaderboard = []

        for name, result in results.items():
            rmse = result.pooled_metrics["rmse"]

            skill = None

            if baseline_error is not None:
                skill = baseline_skill_score(rmse, baseline_error)

            leaderboard.append(
                {
                    "model": name,
                    "rmse": rmse,
                    "mae": result.pooled_metrics["mae"],
                    "smape": result.pooled_metrics["smape"],
                    "mean_fold_rmse": (result.mean_metrics["rmse"]),
                    "rmse_stability": (result.std_metrics["rmse"]),
                    "skill_score": skill,
                    "folds": result.completed_folds,
                    "predictions": result.total_predictions,
                    "training_seconds": (result.total_training_seconds),
                    "prediction_seconds": (result.total_prediction_seconds),
                }
            )

        leaderboard.sort(key=lambda item: item["rmse"])

        for rank, entry in enumerate(leaderboard, start=1):
            entry["rank"] = rank

        return {
            "configuration": config.model_dump(),
            "baseline": baseline,
            "successful_models": len(results),
            "failed_models": failures,
            "leaderboard": leaderboard,
            "results": {name: result.model_dump(mode="json") for name, result in results.items()},
            "total_seconds": perf_counter() - started,
        }
