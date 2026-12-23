"""Built-in demonstration dataset endpoints."""

from fastapi import APIRouter, HTTPException

from chronoslab.core.config import get_settings
from chronoslab.services.dataset_store import DatasetStore

router = APIRouter(
    prefix="/samples",
    tags=["Demonstration Data"],
)


@router.get("")
def list_samples():
    """List available demonstration datasets."""

    path = get_settings().data_dir / "samples" / "energy_consumption.csv"

    return [
        {
            "id": "energy",
            "name": "Energy Consumption",
            "description": (
                "Three years of synthetic hourly energy "
                "consumption with seasonal patterns, "
                "missing values, and injected anomalies."
            ),
            "available": path.is_file(),
            "synthetic": True,
        }
    ]


@router.post("/energy/import", status_code=201)
def import_energy_sample():
    """Register the built-in energy dataset."""

    path = get_settings().data_dir / "samples" / "energy_consumption.csv"

    if not path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Sample dataset is unavailable.",
        )

    return DatasetStore().register(
        path,
        "energy_consumption.csv",
    )
