"""Tests for backtesting and forecasting diagnostics."""

import numpy as np
import pandas as pd
import pytest
from chronoslab.core.exceptions import EvaluationError
from chronoslab.evaluation.backtester import Backtester
from chronoslab.evaluation.comparison import ModelComparator
from chronoslab.evaluation.diagnostics import (
    baseline_skill_score,
    prediction_interval_metrics,
    residual_diagnostics,
)
from chronoslab.evaluation.schemas import BacktestConfig
from chronoslab.evaluation.windows import generate_windows
from chronoslab.forecasting.baselines import (
    DriftForecaster,
    NaiveForecaster,
    SeasonalNaiveForecaster,
)
from chronoslab.forecasting.schemas import ForecastConfig


@pytest.fixture
def series():
    return pd.Series(
        np.arange(240, dtype=float),
        index=pd.date_range(
            "2025-01-01",
            periods=240,
            freq="h",
        ),
    )


@pytest.fixture
def config():
    return BacktestConfig(
        initial_train_size=120,
        horizon=12,
        step_size=12,
        max_folds=5,
        seasonal_period=24,
    )


def test_expanding_windows(config):
    windows = generate_windows(240, config)

    assert len(windows) == 5

    assert windows[0].train_start == 0
    assert windows[-1].train_start == 0

    assert windows[-1].train_end > windows[0].train_end


def test_sliding_windows(config):
    config.mode = "sliding"

    windows = generate_windows(240, config)

    assert windows[1].train_start == 12

    assert all(window.train_end - window.train_start == 120 for window in windows)


def test_no_window_overlap_with_training(config):
    windows = generate_windows(240, config)

    assert all(window.train_end <= window.test_start for window in windows)


def test_gap_windows(config):
    config.gap = 5

    windows = generate_windows(240, config)

    assert windows[0].test_start == 125


def test_insufficient_windows(config):
    with pytest.raises(EvaluationError):
        generate_windows(100, config)


def test_window_count_limit(config):
    config.max_folds = 2

    assert len(generate_windows(240, config)) == 2


def test_backtest_fold_count(series, config):
    result = Backtester().run(
        series,
        NaiveForecaster,
        config,
    )

    assert result.completed_folds == 5


def test_backtest_prediction_count(series, config):
    result = Backtester().run(
        series,
        NaiveForecaster,
        config,
    )

    assert result.total_predictions == 60


def test_perfect_drift_backtest(series, config):
    result = Backtester().run(
        series,
        DriftForecaster,
        config,
    )

    assert result.pooled_metrics["rmse"] == pytest.approx(0)


def test_backtest_gap_forecasting(series, config):
    config.gap = 5

    result = Backtester().run(
        series,
        DriftForecaster,
        config,
    )

    assert result.pooled_metrics["rmse"] == pytest.approx(0)


def test_horizon_metrics(series, config):
    result = Backtester().run(
        series,
        NaiveForecaster,
        config,
    )

    assert len(result.horizon_metrics) == 12

    assert result.horizon_metrics[0]["horizon"] == 1

    assert result.horizon_metrics[-1]["horizon"] == 12


def test_missing_targets_not_imputed(series, config):
    series.iloc[125] = np.nan

    result = Backtester().run(
        series,
        NaiveForecaster,
        config,
    )

    assert result.total_predictions == 59
    assert result.folds[0].actual[5] is None


def test_missing_training_values(series, config):
    series.iloc[20] = np.nan

    result = Backtester().run(
        series,
        NaiveForecaster,
        config,
    )

    assert result.completed_folds == 5


def test_future_values_do_not_change_first_fold(series, config):
    first = Backtester().run(
        series,
        NaiveForecaster,
        config,
    )

    modified = series.copy()
    modified.iloc[120:] = 99999

    second = Backtester().run(
        modified,
        NaiveForecaster,
        config,
    )

    assert first.folds[0].predicted == second.folds[0].predicted


def test_fresh_model_per_fold(series, config):
    models = []

    def factory():
        model = NaiveForecaster()
        models.append(model)
        return model

    Backtester().run(series, factory, config)

    assert len(models) == 5

    assert len({id(model) for model in models}) == 5


def test_backtest_interval_metrics(series, config):
    result = Backtester().run(
        series,
        NaiveForecaster,
        config,
    )

    assert "empirical_coverage" in (result.folds[0].interval_metrics)


def test_unsorted_series(series, config):
    with pytest.raises(EvaluationError):
        Backtester().run(
            series.iloc[::-1],
            NaiveForecaster,
            config,
        )


def test_irregular_series(series, config):
    with pytest.raises(EvaluationError):
        Backtester().run(
            series.drop(series.index[10]),
            NaiveForecaster,
            config,
        )


def test_model_comparison(series, config):
    result = ModelComparator().compare(
        series,
        {
            "naive": NaiveForecaster,
            "drift": DriftForecaster,
        },
        config,
        baseline="naive",
    )

    assert result["leaderboard"][0]["model"] == "drift"
    assert result["leaderboard"][0]["skill_score"] == 1


def test_model_failure_is_recorded(series, config):
    def broken():
        raise RuntimeError("Test failure")

    result = ModelComparator().compare(
        series,
        {
            "naive": NaiveForecaster,
            "broken": broken,
        },
        config,
    )

    assert result["successful_models"] == 1
    assert "broken" in result["failed_models"]


def test_invalid_baseline(series, config):
    with pytest.raises(EvaluationError):
        ModelComparator().compare(
            series,
            {"naive": NaiveForecaster},
            config,
            baseline="unknown",
        )


def test_empty_comparison(series, config):
    with pytest.raises(EvaluationError):
        ModelComparator().compare(series, {}, config)


def test_interval_coverage():
    result = prediction_interval_metrics(
        [1, 2, 3, 4],
        [0, 1, 2, 0],
        [2, 3, 4, 3],
    )

    assert result["empirical_coverage"] == 0.75


def test_invalid_intervals():
    with pytest.raises(EvaluationError):
        prediction_interval_metrics(
            [1, 2],
            [2, 3],
            [0, 1],
        )


def test_interval_width():
    result = prediction_interval_metrics(
        [1, 2],
        [0, 1],
        [2, 3],
    )

    assert result["mean_interval_width"] == 2


def test_residual_bias():
    result = residual_diagnostics(
        [10, 20, 30],
        [8, 18, 28],
    )

    assert result["mean"] == 2
    assert result["underprediction_rate"] == 1


def test_residual_autocorrelation():
    rng = np.random.default_rng(42)

    actual = rng.normal(0, 1, 100)

    result = residual_diagnostics(
        actual,
        np.zeros(100),
    )

    assert result["ljung_box"] is not None


def test_baseline_skill():
    assert baseline_skill_score(5, 10) == 0.5


def test_negative_baseline_skill():
    assert baseline_skill_score(15, 10) == -0.5


def test_zero_baseline_error():
    assert baseline_skill_score(0, 0) is None


def test_serialization(series, config):
    result = Backtester().run(
        series,
        SeasonalNaiveForecaster,
        config,
    )

    assert "folds" in result.model_dump_json()


def test_seasonal_baseline():
    series = pd.Series(np.tile(np.arange(24), 10))

    result = Backtester().run(
        series,
        lambda: SeasonalNaiveForecaster(ForecastConfig(seasonal_period=24)),
        BacktestConfig(
            initial_train_size=120,
            horizon=24,
            step_size=24,
            max_folds=3,
        ),
    )

    assert result.pooled_metrics["rmse"] == 0
