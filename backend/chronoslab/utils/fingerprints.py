"""Dataset and artifact fingerprinting utilities."""

import hashlib
import json
from pathlib import Path

import pandas as pd


def file_sha256(path: str | Path) -> str:
    """Calculate a SHA-256 fingerprint without loading the entire file."""

    digest = hashlib.sha256()

    with Path(path).open("rb") as stream:
        for chunk in iter(
            lambda: stream.read(1024 * 1024),
            b"",
        ):
            digest.update(chunk)

    return digest.hexdigest()


def dataframe_fingerprint(
    dataframe: pd.DataFrame,
) -> str:
    """Fingerprint tabular content, ordering, index, and schema."""

    digest = hashlib.sha256()

    schema = {
        "columns": [str(column) for column in dataframe.columns],
        "dtypes": [str(dtype) for dtype in dataframe.dtypes],
        "shape": list(dataframe.shape),
        "index_type": type(dataframe.index).__name__,
        "index_dtype": str(dataframe.index.dtype),
    }

    digest.update(
        json.dumps(
            schema,
            sort_keys=True,
        ).encode("utf-8")
    )

    hashes = pd.util.hash_pandas_object(
        dataframe,
        index=True,
    )

    digest.update(hashes.to_numpy(dtype="<u8").tobytes())

    return digest.hexdigest()
