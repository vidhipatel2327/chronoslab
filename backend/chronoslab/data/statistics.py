"""Statistical analysis and distribution intelligence."""

from typing import Any

import numpy as np
import pandas as pd
from scipy import stats

from chronoslab.core.exceptions import DataValidationError
from chronoslab.data.profiler import safe_float


class StatisticalAnalyzer:
    """Perform advanced exploratory statistical analysis."""

    def numeric_columns(
        self,
        dataframe: pd.DataFrame,
    ) -> pd.DataFrame:
        """Select finite numeric variables."""

        return dataframe.select_dtypes(include=[np.number]).replace([np.inf, -np.inf], np.nan)

    def correlation_matrix(
        self,
        dataframe: pd.DataFrame,
        method: str = "pearson",
    ) -> dict[str, Any]:
        """Calculate pairwise correlation coefficients."""

        if method not in {"pearson", "spearman", "kendall"}:
            raise DataValidationError(f"Unsupported correlation method: {method}")

        numeric = self.numeric_columns(dataframe)

        if numeric.shape[1] < 2:
            raise DataValidationError("At least two numeric columns are required.")

        matrix = numeric.corr(method=method)

        return {
            "method": method,
            "columns": list(matrix.columns),
            "matrix": [[safe_float(value) for value in row] for row in matrix.to_numpy()],
        }

    def distribution(
        self,
        series: pd.Series,
        bins: int = 30,
    ) -> dict[str, Any]:
        """Analyze a numeric distribution."""

        if not 2 <= bins <= 200:
            raise DataValidationError("Histogram bins must be between 2 and 200.")

        values = (
            pd.to_numeric(series, errors="coerce")
            .replace([np.inf, -np.inf], np.nan)
            .dropna()
            .to_numpy(dtype=float)
        )

        if len(values) < 3:
            raise DataValidationError("At least three numeric observations are required.")

        counts, edges = np.histogram(values, bins=bins)

        q1, median, q3 = np.quantile(values, [0.25, 0.5, 0.75])

        iqr = q3 - q1
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr

        outliers = values[(values < lower) | (values > upper)]

        normality = None

        if len(values) >= 8 and np.ptp(values) > 0:
            statistic, p_value = stats.normaltest(values)

            normality = {
                "test": "D'Agostino-Pearson",
                "statistic": safe_float(statistic),
                "p_value": safe_float(p_value),
                "reject_normality": bool(p_value < 0.05),
            }

        return {
            "column": str(series.name),
            "count": len(values),
            "mean": safe_float(np.mean(values)),
            "median": safe_float(median),
            "standard_deviation": safe_float(np.std(values, ddof=1)),
            "minimum": safe_float(np.min(values)),
            "maximum": safe_float(np.max(values)),
            "q1": safe_float(q1),
            "q3": safe_float(q3),
            "iqr": safe_float(iqr),
            "lower_fence": safe_float(lower),
            "upper_fence": safe_float(upper),
            "outlier_count": len(outliers),
            "outlier_percentage": (len(outliers) / len(values) * 100),
            "histogram": {
                "counts": counts.tolist(),
                "edges": edges.tolist(),
            },
            "normality": normality,
        }
