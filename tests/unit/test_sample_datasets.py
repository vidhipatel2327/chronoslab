"""Tests for reproducible demonstration datasets."""

import pandas as pd
import pytest
from chronoslab.data.samples import GENERATORS, SAMPLE_CATALOG

EXPECTED_ROWS = {
    "retail": 1096,
    "weather": 17520,
    "financial": 1000,
    "industrial": 8640,
    "traffic": 8760,
}


@pytest.mark.parametrize("sample_id", list(GENERATORS))
def test_sample_structure(sample_id):
    frame = GENERATORS[sample_id]()

    assert len(frame) == EXPECTED_ROWS[sample_id]
    assert "timestamp" in frame.columns
    assert frame["timestamp"].is_monotonic_increasing
    assert frame["timestamp"].is_unique
    assert len(frame.select_dtypes(include="number").columns) >= 1


@pytest.mark.parametrize("sample_id", list(GENERATORS))
def test_sample_reproducibility(sample_id):
    first = GENERATORS[sample_id]()
    second = GENERATORS[sample_id]()

    pd.testing.assert_frame_equal(first, second)


def test_catalog_contains_all_samples():
    assert len(SAMPLE_CATALOG) == 6
    assert "energy" in SAMPLE_CATALOG

    for sample_id in GENERATORS:
        assert sample_id in SAMPLE_CATALOG


def test_industrial_anomaly_labels():
    frame = GENERATORS["industrial"]()

    assert frame["is_anomaly"].sum() == 65


def test_traffic_anomaly_labels():
    frame = GENERATORS["traffic"]()

    assert frame["is_anomaly"].sum() == 40
    assert (frame["visits"] >= 0).all()


def test_retail_sales_are_nonnegative():
    frame = GENERATORS["retail"]()

    assert (frame["sales"] >= 0).all()
    assert (frame["customers"] >= 0).all()
