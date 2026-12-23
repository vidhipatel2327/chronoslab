"""Capture software environment metadata."""

import platform
from importlib.metadata import PackageNotFoundError, version


def capture_environment() -> dict:
    """Record package versions for reproducibility."""

    packages = [
        "numpy",
        "pandas",
        "scipy",
        "scikit-learn",
        "statsmodels",
        "torch",
        "xgboost",
        "shap",
        "sqlalchemy",
        "joblib",
        "chronoslab",
    ]

    versions = {}

    for package in packages:
        try:
            versions[package] = version(package)

        except PackageNotFoundError:
            versions[package] = None

    return {
        "python": platform.python_version(),
        "platform": platform.system(),
        "architecture": platform.machine(),
        "packages": versions,
    }
