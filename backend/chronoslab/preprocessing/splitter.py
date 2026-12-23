"""Leakage-aware chronological dataset partitioning."""

from dataclasses import dataclass

import pandas as pd

from chronoslab.core.exceptions import PreprocessingError
from chronoslab.preprocessing.schemas import SplitConfig


@dataclass
class DatasetSplit:
    """Independent chronological dataset partitions."""

    train: pd.DataFrame
    validation: pd.DataFrame
    test: pd.DataFrame


class ChronologicalSplitter:
    """Split datasets without randomizing temporal order."""

    def split(
        self,
        dataframe: pd.DataFrame,
        config: SplitConfig | None = None,
    ) -> DatasetSplit:
        """Create ordered training, validation, and test sets."""

        config = config or SplitConfig()

        if not dataframe.index.is_monotonic_increasing:
            raise PreprocessingError("Dataset must be chronologically sorted.")

        if dataframe.index.has_duplicates:
            raise PreprocessingError("Dataset index must be unique.")

        count = len(dataframe)

        train_end = int(count * config.train_ratio)

        validation_end = train_end + int(count * config.validation_ratio)

        train = dataframe.iloc[:train_end].copy()

        validation = dataframe.iloc[train_end + config.gap : validation_end].copy()

        test = dataframe.iloc[validation_end + config.gap :].copy()

        if len(train) < config.minimum_train_rows:
            raise PreprocessingError("Insufficient training observations.")

        if validation.empty or test.empty:
            raise PreprocessingError("Validation or test partition is empty.")

        return DatasetSplit(
            train=train,
            validation=validation,
            test=test,
        )
