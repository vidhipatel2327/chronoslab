"""Chronological backtesting window generation."""

from dataclasses import dataclass

from chronoslab.core.exceptions import EvaluationError
from chronoslab.evaluation.schemas import BacktestConfig


@dataclass(frozen=True)
class BacktestWindow:
    """Immutable chronological partition boundaries."""

    fold: int

    train_start: int
    train_end: int

    test_start: int
    test_end: int


def generate_windows(
    observations: int,
    config: BacktestConfig,
) -> list[BacktestWindow]:
    """Generate expanding or sliding forecasting windows."""

    windows = []

    train_end = config.initial_train_size

    while len(windows) < config.max_folds:
        test_start = train_end + config.gap
        test_end = test_start + config.horizon

        if test_end > observations:
            break

        if config.mode == "sliding":
            train_start = train_end - config.initial_train_size
        else:
            train_start = 0

        windows.append(
            BacktestWindow(
                fold=len(windows) + 1,
                train_start=train_start,
                train_end=train_end,
                test_start=test_start,
                test_end=test_end,
            )
        )

        train_end += config.step_size

    if not windows:
        raise EvaluationError("Insufficient observations for backtesting.")

    return windows
