"""Generate reproducible demonstration datasets."""

from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "samples"


def generate_energy_dataset() -> pd.DataFrame:
    """Generate synthetic hourly energy consumption observations."""

    rng = np.random.default_rng(42)

    timestamps = pd.date_range(
        start="2023-01-01",
        end="2025-12-31 23:00",
        freq="h",
    )

    count = len(timestamps)
    time = np.arange(count)

    daily_cycle = np.sin(2 * np.pi * time / 24 - np.pi / 2)

    weekly_cycle = np.sin(2 * np.pi * time / (24 * 7))

    annual_cycle = np.sin(2 * np.pi * time / (24 * 365.25))

    temperature = 20 + 12 * annual_cycle + 4 * daily_cycle + rng.normal(0, 1.5, count)

    trend = time * 0.002

    energy = (
        250
        + trend
        + 35 * daily_cycle
        + 15 * weekly_cycle
        + 25 * annual_cycle
        + 2 * np.abs(temperature - 21)
        + rng.normal(0, 8, count)
    )

    is_anomaly = np.zeros(count, dtype=bool)

    anomaly_indices = rng.choice(
        count,
        size=120,
        replace=False,
    )

    energy[anomaly_indices] += rng.uniform(
        80,
        180,
        size=len(anomaly_indices),
    )

    is_anomaly[anomaly_indices] = True

    dataframe = pd.DataFrame(
        {
            "timestamp": timestamps,
            "energy_kwh": np.round(energy, 3),
            "temperature_c": np.round(temperature, 3),
            "humidity": np.round(
                np.clip(
                    60 - temperature + rng.normal(0, 5, count),
                    15,
                    95,
                ),
                3,
            ),
            "is_weekend": timestamps.day_of_week >= 5,
            "is_anomaly": is_anomaly,
        }
    )

    eligible = np.flatnonzero(~is_anomaly)

    missing_indices = rng.choice(
        eligible,
        size=80,
        replace=False,
    )

    dataframe.loc[missing_indices, "energy_kwh"] = np.nan

    return dataframe


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)

    dataframe = generate_energy_dataset()
    path = OUTPUT / "energy_consumption.csv"

    dataframe.to_csv(path, index=False)

    print("ChronosLab sample dataset generated.")
    print(f"File: {path}")
    print(f"Rows: {len(dataframe):,}")
    print(f"Columns: {len(dataframe.columns)}")
    print(f"Anomalies: {dataframe['is_anomaly'].sum()}")
    print(f"Missing values: {dataframe['energy_kwh'].isna().sum()}")


def generate_additional_samples() -> None:
    """Generate the expanded demonstration library."""

    from chronoslab.data.samples import GENERATORS, SAMPLE_CATALOG

    OUTPUT.mkdir(parents=True, exist_ok=True)

    for sample_id, generator in GENERATORS.items():
        dataframe = generator()
        path = OUTPUT / SAMPLE_CATALOG[sample_id]["filename"]

        dataframe.to_csv(path, index=False)

        print(f"Generated {path.name}: {len(dataframe):,} rows")


if __name__ == "__main__":
    main()
    generate_additional_samples()
