"""Persistent local dataset storage."""

import json
from datetime import UTC, datetime
from pathlib import Path
from uuid import UUID, uuid4

import pandas as pd

from chronoslab.core.config import get_settings
from chronoslab.core.exceptions import DataValidationError
from chronoslab.data.loader import DatasetLoader
from chronoslab.utils.fingerprints import file_sha256


class DatasetStore:
    """Manage validated local datasets."""

    def __init__(self, directory: Path | None = None):
        self.settings = get_settings()

        self.directory = Path(directory or self.settings.data_dir / "uploads").resolve()

        self.directory.mkdir(parents=True, exist_ok=True)

        self.loader = DatasetLoader()

    def _identifier(self, dataset_id: str) -> str:
        """Validate a dataset identifier."""

        try:
            return str(UUID(dataset_id))

        except (ValueError, TypeError) as exc:
            raise DataValidationError("Invalid dataset identifier.") from exc

    def _metadata_path(self, dataset_id: str) -> Path:
        identifier = self._identifier(dataset_id)

        return self.directory / f"{identifier}.json"

    def register(
        self,
        source: Path,
        original_name: str,
    ) -> dict:
        """Validate and persist an uploaded dataset."""

        extension = source.suffix.lower()

        if extension not in self.settings.supported_formats:
            raise DataValidationError("Unsupported dataset format.")

        fingerprint = file_sha256(source)

        for existing in self.list_datasets():
            if existing.get("sha256") != fingerprint:
                continue

            if existing.get("format") != extension:
                continue

            artifact = (
                self.directory / existing["filename"]
            ).resolve()

            if artifact.parent != self.directory:
                continue

            if not artifact.is_file():
                continue

            if file_sha256(artifact) == fingerprint:
                return existing

        dataframe = self.loader.load(source)

        identifier = str(uuid4())

        destination = self.directory / f"{identifier}.dataset{extension}"

        metadata_path = self._metadata_path(identifier)

        import shutil

        try:
            shutil.copyfile(source, destination)

            metadata = {
                "id": identifier,
                "name": Path(original_name).name,
                "filename": destination.name,
                "format": extension,
                "rows": len(dataframe),
                "columns": len(dataframe.columns),
                "column_names": list(dataframe.columns),
                "size_bytes": destination.stat().st_size,
                "sha256": file_sha256(destination),
                "created_at": datetime.now(UTC).isoformat(),
            }

            metadata_path.write_text(json.dumps(metadata, indent=2))

            return metadata

        except Exception:
            destination.unlink(missing_ok=True)
            metadata_path.unlink(missing_ok=True)
            raise

    def get(self, dataset_id: str) -> dict:
        """Retrieve dataset metadata."""

        path = self._metadata_path(dataset_id)

        if not path.is_file():
            raise DataValidationError("Dataset not found.")

        return json.loads(path.read_text())

    def list_datasets(self) -> list[dict]:
        """List registered datasets."""

        results = []

        for path in self.directory.glob("*.json"):
            try:
                UUID(path.stem)

                metadata = json.loads(path.read_text())

                results.append(metadata)

            except (ValueError, OSError):
                continue

        return sorted(
            results,
            key=lambda item: item["created_at"],
            reverse=True,
        )

    def load(self, dataset_id: str) -> pd.DataFrame:
        """Load a registered dataset."""

        metadata = self.get(dataset_id)

        path = (self.directory / metadata["filename"]).resolve()

        if path.parent != self.directory:
            raise DataValidationError("Invalid dataset storage path.")

        if not path.is_file():
            raise DataValidationError("Dataset artifact is missing.")

        if file_sha256(path) != metadata["sha256"]:
            raise DataValidationError("Dataset integrity verification failed.")

        return self.loader.load(path)

    def delete(self, dataset_id: str) -> None:
        """Remove a registered dataset."""

        metadata = self.get(dataset_id)

        path = (self.directory / metadata["filename"]).resolve()

        if path.parent != self.directory:
            raise DataValidationError("Invalid dataset storage path.")

        path.unlink(missing_ok=True)

        self._metadata_path(dataset_id).unlink(missing_ok=True)
