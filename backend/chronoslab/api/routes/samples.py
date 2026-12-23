"""Built-in demonstration dataset endpoints."""

from fastapi import APIRouter, HTTPException

from chronoslab.core.config import get_settings
from chronoslab.data.samples import SAMPLE_CATALOG
from chronoslab.services.dataset_store import DatasetStore

router = APIRouter(
    prefix="/samples",
    tags=["Demonstration Data"],
)


@router.get("")
def list_samples():
    """List available demonstration datasets."""

    directory = get_settings().data_dir / "samples"

    return [
        {
            "id": sample_id,
            "name": metadata["name"],
            "filename": metadata["filename"],
            "description": metadata["description"],
            "available": (directory / metadata["filename"]).is_file(),
            "synthetic": True,
        }
        for sample_id, metadata in SAMPLE_CATALOG.items()
    ]


@router.post("/{sample_id}/import", status_code=201)
def import_sample(sample_id: str):
    """Register a built-in synthetic demonstration dataset."""

    metadata = SAMPLE_CATALOG.get(sample_id)

    if metadata is None:
        raise HTTPException(
            status_code=404,
            detail="Unknown demonstration dataset.",
        )

    filename = metadata["filename"]
    path = get_settings().data_dir / "samples" / filename

    if not path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Sample dataset is unavailable.",
        )

    return DatasetStore().register(path, filename)
