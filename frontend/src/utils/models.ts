import type { ModelFamily } from '../types/forecasting'

export const MODEL_FAMILIES: Record<ModelFamily, string[]> = {
  statistical: [
    'naive',
    'seasonal_naive',
    'drift',
    'moving_average',
    'simple_exponential',
    'holt',
    'holt_winters',
    'arima',
    'sarima',
  ],
  machine_learning: [
    'linear_regression',
    'ridge',
    'random_forest',
    'extra_trees',
    'gradient_boosting',
    'hist_gradient_boosting',
    'xgboost',
  ],
  deep_learning: [
    'lstm',
    'gru',
    'mlp',
  ],
}

export function modelLabel(name: string) {
  return name.replaceAll('_', ' ').replace(
    /\b\w/g,
    (letter) => letter.toUpperCase(),
  )
}

