"""Multi-format dataset ingestion engine."""

from pathlib import Path

import pandas as pd

from chronoslab.core.config import get_settings
from chronoslab.core.exceptions import (
    DataIngestionError,
    DataValidationError,
    UnsupportedFormatError,
)


class DatasetLoader:
    """Load and validate datasets from supported file formats."""

    def __init__(self) -> None:
        self.settings = get_settings()

    def load(self, file_path: str | Path) -> pd.DataFrame:
        """Load a dataset and perform structural validation."""

        path = Path(file_path).expanduser().resolve()

        if not path.exists():
            raise DataIngestionError(f"Dataset does not exist: {path}")

        if not path.is_file():
            raise DataIngestionError(f"Path is not a file: {path}")

        extension = path.suffix.lower()

        if extension not in self.settings.supported_formats:
            raise UnsupportedFormatError(f"Unsupported dataset format: {extension}")

        file_size = path.stat().st_size

        if file_size > self.settings.max_upload_mb * 1024 * 1024:
            raise DataValidationError(f"Dataset exceeds {self.settings.max_upload_mb} MB.")

        try:
            dataframe = self._read_file(path, extension)

        except Exception as exc:
            raise DataIngestionError(f"Unable to read dataset '{path.name}': {exc}") from exc

        return self.validate(dataframe)

    def _read_file(
        self,
        path: Path,
        extension: str,
    ) -> pd.DataFrame:
        """Dispatch the file to the appropriate reader."""

        row_limit = self.settings.max_dataset_rows + 1

        if extension == ".csv":
            return pd.read_csv(path, nrows=row_limit)

        if extension == ".tsv":
            return pd.read_csv(
                path,
                sep="\t",
                nrows=row_limit,
            )

        if extension == ".xlsx":
            return pd.read_excel(
                path,
                engine="openpyxl",
                nrows=row_limit,
            )

        if extension == ".json":
            return pd.read_json(path)

        if extension == ".parquet":
            return pd.read_parquet(path)

        raise UnsupportedFormatError(extension)

    def validate(self, dataframe: pd.DataFrame) -> pd.DataFrame:
        """Validate dataset dimensions and normalize column names."""

        if not isinstance(dataframe, pd.DataFrame):
            raise DataValidationError("Expected a Pandas DataFrame.")

        if dataframe.empty:
            raise DataValidationError("Dataset is empty.")

        rows, columns = dataframe.shape

        if rows > self.settings.max_dataset_rows:
            raise DataValidationError(f"Dataset contains too many rows: {rows:,}.")

        if columns > self.settings.max_dataset_columns:
            raise DataValidationError(f"Dataset contains too many columns: {columns:,}.")

        dataframe = dataframe.copy()

        dataframe.columns = [str(column).strip() for column in dataframe.columns]

        if any(not column for column in dataframe.columns):
            raise DataValidationError("Dataset contains an empty column name.")

        if dataframe.columns.duplicated().any():
            raise DataValidationError("Dataset contains duplicate column names.")

        return dataframe
