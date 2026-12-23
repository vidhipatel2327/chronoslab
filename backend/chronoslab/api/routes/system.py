"""System health and hardware monitoring endpoints."""

import platform
from importlib.metadata import version

import psutil
from fastapi import APIRouter

from chronoslab.core.config import get_settings

router = APIRouter(
    prefix="/system",
    tags=["System"],
)


@router.get("/health")
def health():
    """Return application health information."""

    settings = get_settings()

    return {
        "status": "healthy",
        "application": settings.app_name,
        "version": settings.app_version,
    }


@router.get("/resources")
def resources():
    """Return CPU, memory, and storage information."""

    memory = psutil.virtual_memory()
    disk = psutil.disk_usage(str(get_settings().artifacts_dir.parent))

    return {
        "platform": platform.system(),
        "architecture": platform.machine(),
        "python": platform.python_version(),
        "cpu": {
            "logical_cores": psutil.cpu_count(),
            "physical_cores": psutil.cpu_count(logical=False),
            "usage_percentage": psutil.cpu_percent(interval=0.1),
        },
        "memory": {
            "total_bytes": memory.total,
            "available_bytes": memory.available,
            "used_bytes": memory.used,
            "usage_percentage": memory.percent,
        },
        "storage": {
            "total_bytes": disk.total,
            "free_bytes": disk.free,
            "usage_percentage": disk.percent,
        },
    }


@router.get("/capabilities")
def capabilities():
    """Describe supported analytical capabilities."""

    hardware = {
        "cpu": True,
        "mps": False,
        "cuda": False,
    }

    try:
        import torch

        hardware["mps"] = torch.backends.mps.is_available()

        hardware["cuda"] = torch.cuda.is_available()

    except ImportError:
        pass

    return {
        "hardware": hardware,
        "forecasting_models": {
            "statistical": [
                "naive",
                "seasonal_naive",
                "drift",
                "moving_average",
                "simple_exponential",
                "holt",
                "holt_winters",
                "arima",
                "sarima",
            ],
            "machine_learning": [
                "linear_regression",
                "ridge",
                "random_forest",
                "extra_trees",
                "gradient_boosting",
                "hist_gradient_boosting",
                "xgboost",
            ],
            "deep_learning": [
                "lstm",
                "gru",
                "mlp",
            ],
        },
        "anomaly_methods": [
            "zscore",
            "modified_zscore",
            "iqr",
            "rolling_zscore",
            "isolation_forest",
            "local_outlier_factor",
            "cusum",
            "ensemble",
        ],
        "supported_formats": list(get_settings().supported_formats),
        "versions": {
            "fastapi": version("fastapi"),
            "pandas": version("pandas"),
            "numpy": version("numpy"),
            "scikit_learn": version("scikit-learn"),
        },
    }
