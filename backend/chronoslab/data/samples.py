"""Reproducible synthetic time-series demonstration datasets."""

import numpy as np
import pandas as pd

SAMPLE_CATALOG = {
    "energy": {
        "name": "Energy Consumption",
        "filename": "energy_consumption.csv",
        "description": (
            "Three years of hourly energy consumption with "
            "seasonality, missing observations and anomalies."
        ),
    },
    "retail": {
        "name": "Retail Sales",
        "filename": "retail_sales.csv",
        "description": (
            "Daily sales with weekly seasonality, annual "
            "patterns, growth and promotional events."
        ),
    },
    "weather": {
        "name": "Weather Monitoring",
        "filename": "weather_monitoring.csv",
        "description": (
            "Hourly temperature, humidity and atmospheric "
            "pressure with daily and annual cycles."
        ),
    },
    "financial": {
        "name": "Financial Market",
        "filename": "financial_market.csv",
        "description": (
            "Synthetic business-day prices, returns and "
            "trading volume with changing volatility."
        ),
    },
    "industrial": {
        "name": "Industrial Sensors",
        "filename": "industrial_sensors.csv",
        "description": (
            "Equipment vibration, temperature and pressure "
            "with injected anomalies and gradual sensor drift."
        ),
    },
    "traffic": {
        "name": "Website Traffic",
        "filename": "website_traffic.csv",
        "description": (
            "Hourly website visits with daily and weekly "
            "patterns, growth and unexpected traffic spikes."
        ),
    },
}


def generate_retail() -> pd.DataFrame:
    """Generate daily retail activity."""

    rng = np.random.default_rng(101)
    dates = pd.date_range("2023-01-01", periods=1096, freq="D")
    t = np.arange(len(dates))

    promotion = rng.random(len(t)) < 0.04

    sales = (
        1500
        + 0.9 * t
        + 220 * np.sin(2 * np.pi * t / 7)
        + 180 * np.cos(2 * np.pi * t / 365.25)
        + promotion * 500
        + rng.normal(0, 65, len(t))
    )

    return pd.DataFrame({
        "timestamp": dates,
        "sales": np.round(np.maximum(sales, 0), 2),
        "customers": np.maximum(
            np.round(sales / 18 + rng.normal(0, 5, len(t))), 0
        ).astype(int),
        "promotion": promotion,
    })


def generate_weather() -> pd.DataFrame:
    """Generate hourly atmospheric observations."""

    rng = np.random.default_rng(102)
    n = 17520
    t = np.arange(n)

    temperature = (
        18
        + 11 * np.sin(2 * np.pi * t / 8760 - np.pi / 2)
        + 5 * np.sin(2 * np.pi * t / 24 - np.pi / 2)
        + rng.normal(0, 1.2, n)
    )

    return pd.DataFrame({
        "timestamp": pd.date_range("2024-01-01", periods=n, freq="h"),
        "temperature_c": np.round(temperature, 3),
        "humidity_pct": np.round(
            np.clip(80 - temperature + rng.normal(0, 4, n), 10, 100), 3
        ),
        "pressure_hpa": np.round(
            1013 + 6 * np.sin(2 * np.pi * t / 120) + rng.normal(0, 2, n), 3
        ),
    })


def generate_financial() -> pd.DataFrame:
    """Generate an illustrative synthetic financial series."""

    rng = np.random.default_rng(103)
    n = 1000
    t = np.arange(n)

    volatility = np.where((t >= 400) & (t < 650), 0.025, 0.009)
    returns = rng.normal(0.0003, volatility)
    price = 100 * np.exp(np.cumsum(returns))

    return pd.DataFrame({
        "timestamp": pd.date_range("2022-01-03", periods=n, freq="B"),
        "closing_price": np.round(price, 4),
        "log_return": np.round(returns, 6),
        "volume": rng.integers(100000, 1000000, n),
    })


def generate_industrial() -> pd.DataFrame:
    """Generate sensor observations with known injected anomalies."""

    rng = np.random.default_rng(104)
    n = 8640
    t = np.arange(n)

    drift = np.maximum(t - 5000, 0) * 0.0004
    vibration = 2.5 + drift + rng.normal(0, 0.12, n)

    anomalies = np.zeros(n, dtype=bool)
    positions = rng.choice(n, size=65, replace=False)
    anomalies[positions] = True
    vibration[positions] += rng.uniform(2, 5, len(positions))

    return pd.DataFrame({
        "timestamp": pd.date_range("2025-01-01", periods=n, freq="15min"),
        "vibration_mm_s": np.round(vibration, 4),
        "temperature_c": np.round(
            65 + 3 * np.sin(2 * np.pi * t / 96) + rng.normal(0, 1, n), 3
        ),
        "pressure_bar": np.round(5 + rng.normal(0, 0.15, n), 3),
        "is_anomaly": anomalies,
    })


def generate_traffic() -> pd.DataFrame:
    """Generate hourly website activity."""

    rng = np.random.default_rng(105)
    n = 8760
    t = np.arange(n)

    visits = (
        500
        + 0.04 * t
        + 230 * np.sin(2 * np.pi * t / 24 - np.pi / 2)
        + 90 * np.sin(2 * np.pi * t / 168)
        + rng.normal(0, 35, n)
    )

    anomalies = np.zeros(n, dtype=bool)
    positions = rng.choice(n, size=40, replace=False)
    anomalies[positions] = True
    visits[positions] += rng.uniform(400, 1200, len(positions))

    visits = np.maximum(np.round(visits), 0).astype(int)

    return pd.DataFrame({
        "timestamp": pd.date_range("2025-01-01", periods=n, freq="h"),
        "visits": visits,
        "page_views": np.round(visits * rng.uniform(1.5, 3.5, n)).astype(int),
        "is_anomaly": anomalies,
    })


GENERATORS = {
    "retail": generate_retail,
    "weather": generate_weather,
    "financial": generate_financial,
    "industrial": generate_industrial,
    "traffic": generate_traffic,
}
