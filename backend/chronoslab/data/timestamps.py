"""Automatic timestamp detection and time-series inspection."""

import pandas as pd

from chronoslab.data.schemas import TimestampProfile


class TimestampDetector:
    """Identify and inspect temporal dataset columns."""

    TIMESTAMP_NAMES = {
        "date",
        "datetime",
        "timestamp",
        "time",
        "ds",
        "created_at",
        "recorded_at",
        "observation_date",
    }

    def detect(self, dataframe: pd.DataFrame) -> str | None:
        """Return the strongest timestamp column candidate."""

        candidates: list[tuple[str, float]] = []

        for column in dataframe.columns:
            series = dataframe[column]

            if pd.api.types.is_datetime64_any_dtype(series):
                candidates.append((column, 2.0))
                continue

            if pd.api.types.is_numeric_dtype(series):
                continue

            sample = series.dropna().head(1000)

            if sample.empty:
                continue

            normalized_name = str(column).lower().strip()

            if normalized_name not in self.TIMESTAMP_NAMES:
                date_like = sample.astype(str).str.contains(
                    r"\d{4}[-/]\d{1,2}[-/]\d{1,2}",
                    regex=True,
                )

                if date_like.mean() < 0.8:
                    continue

            parsed = pd.to_datetime(
                sample,
                errors="coerce",
                format="mixed",
                utc=True,
            )

            success_ratio = float(parsed.notna().mean())

            if success_ratio >= 0.8:
                name_bonus = 0.5 if normalized_name in self.TIMESTAMP_NAMES else 0.0

                candidates.append((column, success_ratio + name_bonus))

        if not candidates:
            return None

        candidates.sort(
            key=lambda candidate: candidate[1],
            reverse=True,
        )

        return candidates[0][0]

    def inspect(
        self,
        dataframe: pd.DataFrame,
        column: str,
    ) -> TimestampProfile:
        """Inspect timestamp ordering, frequency, and quality."""

        parsed = pd.to_datetime(
            dataframe[column],
            errors="coerce",
            format="mixed",
            utc=True,
        )

        valid = parsed.dropna()

        if valid.empty:
            return TimestampProfile(
                column=column,
                invalid_timestamps=len(parsed),
            )

        ordered = pd.DatetimeIndex(valid.drop_duplicates().sort_values())

        frequency = None

        if len(ordered) >= 3:
            try:
                with pd.option_context("future.infer_freq_returns_offset", True):
                    inferred = pd.infer_freq(ordered)

                frequency = getattr(inferred, "freqstr", inferred)
            except ValueError:
                frequency = None

        return TimestampProfile(
            column=column,
            start_date=valid.min().to_pydatetime(),
            end_date=valid.max().to_pydatetime(),
            inferred_frequency=frequency,
            is_regular=frequency is not None,
            is_sorted=bool(valid.is_monotonic_increasing),
            duplicate_timestamps=int(valid.duplicated().sum()),
            invalid_timestamps=int(parsed.isna().sum()),
        )
