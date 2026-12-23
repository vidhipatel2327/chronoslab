import type {
  BacktestConfig,
  BacktestModelEntry,
  EvaluationMetric,
} from '../types/backtesting'

export const EVALUATION_METRICS: {
  value: EvaluationMetric
  label: string
  description: string
}[] = [
  {
    value: 'rmse',
    label: 'RMSE',
    description: 'Root mean squared error',
  },
  {
    value: 'mae',
    label: 'MAE',
    description: 'Mean absolute error',
  },
  {
    value: 'mse',
    label: 'MSE',
    description: 'Mean squared error',
  },
  {
    value: 'mape',
    label: 'MAPE',
    description: 'Mean absolute percentage error',
  },
  {
    value: 'smape',
    label: 'SMAPE',
    description: 'Symmetric mean absolute percentage error',
  },
  {
    value: 'mase',
    label: 'MASE',
    description: 'Mean absolute scaled error',
  },
]

export function defaultBacktestConfig(): BacktestConfig {
  return {
    mode: 'expanding',
    initial_train_size: 720,
    horizon: 48,
    step_size: 48,
    max_folds: 5,
    seasonal_period: 24,
    gap: 0,
  }
}

export function defaultBacktestModels(): BacktestModelEntry[] {
  return [
    {
      id: 'seasonal-naive',
      name: 'Seasonal Naive',
      selection: {
        family: 'statistical',
        parameters: {
          model: 'seasonal_naive',
        },
      },
    },
    {
      id: 'ridge-cyclical',
      name: 'Ridge Cyclical',
      selection: {
        family: 'machine_learning',
        parameters: {
          model: 'ridge',
          alpha: 10,
          feature_config: {
            calendar_features: false,
            cyclical_encoding: true,
          },
          preprocessing: {
            scaling: 'standard',
          },
        },
      },
    },
    {
      id: 'extra-trees',
      name: 'Extra Trees',
      selection: {
        family: 'machine_learning',
        parameters: {
          model: 'extra_trees',
          n_estimators: 100,
          max_depth: 6,
          random_seed: 42,
          feature_config: {
            calendar_features: false,
            cyclical_encoding: true,
          },
        },
      },
    },
  ]
}

export function estimateFolds(
  observations: number,
  config: BacktestConfig,
): number {
  const remaining =
    observations -
    config.initial_train_size -
    config.gap -
    config.horizon

  if (
    !Number.isFinite(remaining) ||
    remaining < 0 ||
    config.step_size < 1
  ) {
    return 0
  }

  return Math.min(
    config.max_folds,
    Math.floor(remaining / config.step_size) + 1,
  )
}

export function formatMetric(
  value: number | null | undefined,
  digits = 3,
): string {
  return value == null || !Number.isFinite(value)
    ? '—'
    : value.toLocaleString(undefined, {
        maximumFractionDigits: digits,
      })
}
