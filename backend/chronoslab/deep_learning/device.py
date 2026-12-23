"""Neural network device selection."""

import torch

from chronoslab.core.exceptions import ModelTrainingError


def resolve_device(requested: str = "auto") -> torch.device:
    """Select an available computation device."""

    if requested == "auto":
        if torch.cuda.is_available():
            return torch.device("cuda")

        if torch.backends.mps.is_available():
            return torch.device("mps")

        return torch.device("cpu")

    if requested == "cuda":
        if not torch.cuda.is_available():
            raise ModelTrainingError("CUDA is unavailable.")

    elif requested == "mps":
        if not torch.backends.mps.is_available():
            raise ModelTrainingError("Apple MPS is unavailable.")

    elif requested != "cpu":
        raise ModelTrainingError(f"Unsupported device: {requested}")

    return torch.device(requested)
