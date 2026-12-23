"""ChronosLab application exception hierarchy."""


class ChronosLabError(Exception):
    """Base exception for ChronosLab."""


class DataIngestionError(ChronosLabError):
    """Raised when a dataset cannot be loaded."""


class UnsupportedFormatError(DataIngestionError):
    """Raised when a file format is unsupported."""


class DataValidationError(ChronosLabError):
    """Raised when a dataset fails validation."""


class TimestampDetectionError(DataValidationError):
    """Raised when a valid timestamp column cannot be identified."""


class PreprocessingError(ChronosLabError):
    """Raised when preprocessing fails."""


class FeatureEngineeringError(ChronosLabError):
    """Raised when feature generation fails."""


class ModelTrainingError(ChronosLabError):
    """Raised when model training fails."""


class ForecastingError(ChronosLabError):
    """Raised when forecasting fails."""


class EvaluationError(ChronosLabError):
    """Raised when model evaluation fails."""


class ExperimentError(ChronosLabError):
    """Raised when experiment management fails."""


class ModelRegistryError(ChronosLabError):
    """Raised when model persistence fails."""
