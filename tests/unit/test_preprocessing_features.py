"""Tests for temporal preprocessing and causal features."""

import numpy as np
import pandas as pd
import pytest
from chronoslab.core.exceptions import (
    FeatureEngineeringError,
    PreprocessingError,
)
from chronoslab.features.engine import FeatureEngineer
from chronoslab.features.schemas import FeatureConfig
from chronoslab.preprocessing.pipeline import NumericPreprocessor
from chronoslab.preprocessing.schemas import (
    PreprocessingConfig,
    SplitConfig,
)
from chronoslab.preprocessing.splitter import ChronologicalSplitter
from chronoslab.preprocessing.temporal import TemporalPreprocessor


@pytest.fixture
def dataset():
    return pd.DataFrame(
        {
            "timestamp": pd.date_range("2025-01-01", periods=500, freq="h"),
            "value": np.arange(500, dtype=float),
        }
    )


@pytest.fixture
def temporal(dataset):
    return TemporalPreprocessor().prepare(dataset, "timestamp")


def test_temporal_index(dataset):
    result = TemporalPreprocessor().prepare(dataset, "timestamp")

    assert isinstance(result.index, pd.DatetimeIndex)
    assert str(result.index.tz) == "UTC"


def test_temporal_sorting(dataset):
    shuffled = dataset.sample(frac=1, random_state=42)

    result = TemporalPreprocessor().prepare(shuffled, "timestamp")

    assert result.index.is_monotonic_increasing


def test_original_dataset_preserved(dataset):
    TemporalPreprocessor().prepare(dataset, "timestamp")

    assert "timestamp" in dataset.columns


def test_missing_timestamp_column(dataset):
    with pytest.raises(PreprocessingError):
        TemporalPreprocessor().prepare(dataset, "missing")


def test_duplicate_timestamp_rejection(dataset):
    duplicated = pd.concat([dataset, dataset.iloc[[0]]])

    with pytest.raises(PreprocessingError):
        TemporalPreprocessor().prepare(duplicated, "timestamp")


def test_duplicate_timestamp_resolution(dataset):
    duplicated = pd.concat([dataset, dataset.iloc[[0]]])

    result = TemporalPreprocessor().prepare(
        duplicated,
        "timestamp",
        duplicate_policy="first",
    )

    assert len(result) == 500


def test_frequency_regularization(dataset):
    incomplete = dataset.drop(index=10)

    result = TemporalPreprocessor().prepare(
        incomplete,
        "timestamp",
        frequency="h",
    )

    assert len(result) == 500
    assert result["value"].isna().sum() == 1


def test_chronological_split(temporal):
    result = ChronologicalSplitter().split(temporal)

    assert len(result.train) == 350
    assert len(result.validation) == 75
    assert len(result.test) == 75


def test_partition_ordering(temporal):
    result = ChronologicalSplitter().split(temporal)

    assert result.train.index.max() < result.validation.index.min()
    assert result.validation.index.max() < result.test.index.min()


def test_split_gap(temporal):
    result = ChronologicalSplitter().split(
        temporal,
        SplitConfig(gap=5),
    )

    assert len(result.validation) == 70
    assert len(result.test) == 70


def test_invalid_split_ratios():
    with pytest.raises(ValueError):
        SplitConfig(
            train_ratio=0.8,
            validation_ratio=0.2,
            test_ratio=0.2,
        )


def test_median_imputation():
    df = pd.DataFrame({"value": [1.0, 2.0, np.nan, 4.0]})

    pipeline = NumericPreprocessor(
        PreprocessingConfig(
            missing_strategy="median",
            scaling="none",
        )
    )

    result = pipeline.fit_transform(df)

    assert result.loc[2, "value"] == 2.0
    assert result.loc[2, "value__missing"] == 1


def test_forward_fill():
    df = pd.DataFrame({"value": [1.0, 5.0, np.nan, 10.0]})

    pipeline = NumericPreprocessor(PreprocessingConfig(scaling="none"))

    result = pipeline.fit_transform(df)

    assert result.loc[2, "value"] == 5.0


def test_standard_scaling(temporal):
    pipeline = NumericPreprocessor()

    result = pipeline.fit_transform(temporal)

    assert result["value"].mean() == pytest.approx(0, abs=1e-10)

    assert result["value"].std(ddof=0) == pytest.approx(1)


def test_transform_requires_fit(temporal):
    with pytest.raises(PreprocessingError):
        NumericPreprocessor().transform(temporal)


def test_training_only_imputation():
    train = pd.DataFrame({"value": [1.0, 2.0, 3.0]})

    test = pd.DataFrame({"value": [np.nan, 10000.0]})

    pipeline = NumericPreprocessor(
        PreprocessingConfig(
            missing_strategy="median",
            scaling="none",
        )
    )

    pipeline.fit(train)

    result = pipeline.transform(test)

    assert result.loc[0, "value"] == 2.0
    assert pipeline.fill_values["value"] == 2.0


def test_training_only_scaling():
    train = pd.DataFrame({"value": [0.0, 1.0, 2.0]})

    test = pd.DataFrame({"value": [100.0, 200.0]})

    pipeline = NumericPreprocessor().fit(train)

    result = pipeline.transform(test)

    assert result["value"].mean() > 100
    assert pipeline.scaler.mean_[0] == pytest.approx(1.0)


def test_outlier_clipping():
    train = pd.DataFrame({"value": [1.0, 2.0, 3.0, 4.0, 5.0]})

    pipeline = NumericPreprocessor(
        PreprocessingConfig(
            clip_outliers=True,
            scaling="none",
        )
    ).fit(train)

    result = pipeline.transform(pd.DataFrame({"value": [1000.0]}))

    assert result.loc[0, "value"] == pytest.approx(7.0)


def test_lag_features(temporal):
    result = FeatureEngineer().transform(temporal, "value")

    assert result.iloc[10]["value_lag_1"] == 9
    assert result.iloc[10]["value_lag_3"] == 7


def test_rolling_features(temporal):
    result = FeatureEngineer().transform(temporal, "value")

    assert result.iloc[10]["value_rolling_6_mean"] == pytest.approx(6.5)


def test_cyclical_encoding(temporal):
    result = FeatureEngineer().transform(temporal, "value")

    assert result.iloc[0]["cycle_hour_sin"] == pytest.approx(0)
    assert result.iloc[0]["cycle_hour_cos"] == pytest.approx(1)


def test_feature_difference(temporal):
    result = FeatureEngineer().transform(temporal, "value")

    assert result.iloc[10]["value_difference_1"] == 1


def test_no_current_target_leakage(temporal):
    engineer = FeatureEngineer()

    original = engineer.transform(temporal, "value")

    modified = temporal.copy()
    modified.iloc[200, 0] = 999999

    changed = engineer.transform(modified, "value")

    pd.testing.assert_series_equal(
        original.iloc[200],
        changed.iloc[200],
    )


def test_no_future_target_leakage(temporal):
    engineer = FeatureEngineer()

    original = engineer.transform(temporal, "value")

    modified = temporal.copy()
    modified.iloc[300:, 0] = 999999

    changed = engineer.transform(modified, "value")

    pd.testing.assert_frame_equal(
        original.iloc[:300],
        changed.iloc[:300],
    )


def test_prefix_invariance(temporal):
    engineer = FeatureEngineer()

    full = engineer.transform(temporal, "value")

    prefix = engineer.transform(temporal.iloc[:300], "value")

    pd.testing.assert_frame_equal(
        full.iloc[:300],
        prefix,
    )


def test_invalid_target(temporal):
    with pytest.raises(FeatureEngineeringError):
        FeatureEngineer().transform(temporal, "missing")


def test_invalid_feature_window():
    with pytest.raises(ValueError):
        FeatureConfig(lags=[0, 1, 2])
