"""Dataset ingestion and analytical API endpoints."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Annotated

from fastapi import (
    APIRouter,
    File,
    HTTPException,
    Query,
    UploadFile,
)
from starlette.concurrency import run_in_threadpool

from chronoslab.core.config import get_settings
from chronoslab.core.exceptions import DataValidationError
from chronoslab.data.profiler import DatasetProfiler
from chronoslab.data.statistics import StatisticalAnalyzer
from chronoslab.services.dataset_store import DatasetStore

router = APIRouter(
    prefix="/datasets",
    tags=["Datasets"],
)


@router.post("/upload", status_code=201)
async def upload_dataset(
    file: Annotated[UploadFile, File()],
):
    """Upload and validate a supported dataset."""

    settings = get_settings()

    filename = file.filename or "dataset"
    extension = Path(filename).suffix.lower()

    try:
        if extension not in settings.supported_formats:
            raise HTTPException(
                status_code=415,
                detail="Unsupported dataset format.",
            )

        limit = settings.max_upload_mb * 1024 * 1024

        with TemporaryDirectory() as directory:
            source = Path(directory) / f"upload{extension}"

            total = 0

            with source.open("wb") as stream:
                while chunk := await file.read(1024 * 1024):
                    total += len(chunk)

                    if total > limit:
                        raise HTTPException(
                            status_code=413,
                            detail="Dataset exceeds upload limit.",
                        )

                    stream.write(chunk)

            return await run_in_threadpool(
                DatasetStore().register,
                source,
                filename,
            )

    finally:
        await file.close()


@router.get("")
def list_datasets():
    """List locally registered datasets."""

    return DatasetStore().list_datasets()


@router.get("/{dataset_id}")
def get_dataset(dataset_id: str):
    """Retrieve dataset metadata."""

    return DatasetStore().get(dataset_id)


@router.get("/{dataset_id}/preview")
def preview_dataset(
    dataset_id: str,
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
):
    """Return a paginated dataset preview."""

    dataframe = DatasetStore().load(dataset_id)

    preview = dataframe.iloc[offset : offset + limit]

    return {
        "dataset_id": dataset_id,
        "columns": list(dataframe.columns),
        "total_rows": len(dataframe),
        "offset": offset,
        "returned_rows": len(preview),
        "rows": json.loads(
            preview.to_json(
                orient="records",
                date_format="iso",
            )
        ),
    }


@router.get("/{dataset_id}/profile")
def profile_dataset(dataset_id: str):
    """Generate a comprehensive statistical profile."""

    store = DatasetStore()

    metadata = store.get(dataset_id)
    dataframe = store.load(dataset_id)

    return DatasetProfiler().profile(
        dataframe,
        metadata["name"],
    )


@router.get("/{dataset_id}/correlations")
def dataset_correlations(
    dataset_id: str,
    method: str = "pearson",
):
    """Calculate a dataset correlation matrix."""

    dataframe = DatasetStore().load(dataset_id)

    return StatisticalAnalyzer().correlation_matrix(
        dataframe,
        method,
    )


@router.get("/{dataset_id}/distribution")
def dataset_distribution(
    dataset_id: str,
    column: str,
    bins: int = Query(default=30, ge=2, le=200),
):
    """Analyze the distribution of a selected variable."""

    dataframe = DatasetStore().load(dataset_id)

    if column not in dataframe.columns:
        raise DataValidationError("Selected column does not exist.")

    return StatisticalAnalyzer().distribution(
        dataframe[column],
        bins,
    )


@router.delete("/{dataset_id}")
def delete_dataset(dataset_id: str):
    """Delete a locally registered dataset."""

    DatasetStore().delete(dataset_id)

    return {
        "deleted": True,
        "dataset_id": dataset_id,
    }
