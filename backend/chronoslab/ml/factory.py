"""Factory for machine learning regression algorithms."""

from sklearn.ensemble import (
    ExtraTreesRegressor,
    GradientBoostingRegressor,
    HistGradientBoostingRegressor,
    RandomForestRegressor,
)
from sklearn.linear_model import LinearRegression, Ridge

from chronoslab.core.exceptions import ModelTrainingError
from chronoslab.ml.schemas import MLModelConfig


def create_regressor(config: MLModelConfig):
    """Instantiate a configured regression algorithm."""

    name = config.model

    if name == "linear_regression":
        return LinearRegression()

    if name == "ridge":
        return Ridge(alpha=config.alpha)

    if name == "random_forest":
        return RandomForestRegressor(
            n_estimators=config.n_estimators,
            max_depth=config.max_depth,
            min_samples_leaf=config.min_samples_leaf,
            random_state=config.random_seed,
            n_jobs=config.n_jobs,
        )

    if name == "extra_trees":
        return ExtraTreesRegressor(
            n_estimators=config.n_estimators,
            max_depth=config.max_depth,
            min_samples_leaf=config.min_samples_leaf,
            random_state=config.random_seed,
            n_jobs=config.n_jobs,
        )

    if name == "gradient_boosting":
        return GradientBoostingRegressor(
            n_estimators=config.n_estimators,
            max_depth=config.max_depth,
            learning_rate=config.learning_rate,
            min_samples_leaf=config.min_samples_leaf,
            random_state=config.random_seed,
        )

    if name == "hist_gradient_boosting":
        return HistGradientBoostingRegressor(
            max_iter=config.n_estimators,
            max_depth=config.max_depth,
            learning_rate=config.learning_rate,
            min_samples_leaf=config.min_samples_leaf,
            random_state=config.random_seed,
            early_stopping=False,
        )

    if name == "xgboost":
        from xgboost import XGBRegressor

        return XGBRegressor(
            n_estimators=config.n_estimators,
            max_depth=config.max_depth,
            learning_rate=config.learning_rate,
            random_state=config.random_seed,
            n_jobs=config.n_jobs,
            objective="reg:squarederror",
            tree_method="hist",
            verbosity=0,
        )

    raise ModelTrainingError(f"Unsupported machine learning model: {name}")
