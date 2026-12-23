"""Temporal normalization and time-series validation."""

import pandas as pd

from chronoslab.core.exceptions import PreprocessingError


class TemporalPreprocessor:
    """Normalize datasets into chronological time series."""

    def prepare(
        self,
        dataframe: pd.DataFrame,
        timestamp_column: str,
        frequency: str | None = None,
        duplicate_policy: str = "raise",
    ) -> pd.DataFrame:
        """Normalize timestamps and optionally regularize intervals."""

        if timestamp_column not in dataframe.columns:
            raise PreprocessingError(f"Timestamp column not found: {timestamp_column}")

        if duplicate_policy not in {"raise", "first", "last"}:
            raise PreprocessingError("Unsupported duplicate policy.")

        df = dataframe.copy()

        df[timestamp_column] = pd.to_datetime(
            df[timestamp_column],
            errors="coerce",
            format="mixed",
            utc=True,
        )

        if df[timestamp_column].isna().any():
            raise PreprocessingError("Dataset contains invalid timestamps.")

        df = df.set_index(timestamp_column)
        df = df.sort_index(kind="stable")

        if df.index.has_duplicates:
            if duplicate_policy == "raise":
                raise PreprocessingError("Dataset contains duplicate timestamps.")

            df = df.loc[~df.index.duplicated(keep=duplicate_policy)]

        if frequency is not None:
            try:
                regularized = df.asfreq(frequency)

                if not df.index.isin(regularized.index).all():
                    raise PreprocessingError("Requested frequency would discard observations.")

                df = regularized

            except (ValueError, TypeError) as exc:
                raise PreprocessingError(f"Invalid frequency: {frequency}") from exc

        return df
