import type { DatasetSelection } from './datasets'
import type { ModelSelection } from './forecasting'

export type BacktestMode =
  | 'expanding'
  | 'sliding'

export type EvaluationMetric =
  | 'mae'
  | 'rmse'
  | 'mse'
  | 'mape'
  | 'smape'
  | 'mase'

export interface BacktestConfig {
  mode: BacktestMode
  initial_train_size: number
  horizon: number
  step_size: number
  max_folds: number
  seasonal_period: number
  gap: number
}

export interface BacktestRequest extends DatasetSelection {
  models: Record<string, ModelSelection>
  backtest: BacktestConfig
  baseline: string | null
}

export interface BacktestModelEntry {
  id: string
  name: string
  selection: ModelSelection
}

export type MetricValues = Record<string, number | null>

export interface BacktestFold {
  fold: number
  train_start: number
  train_end: number
  test_start: number
  test_end: number
  training_observations: number
  evaluated_observations: number
  metrics: MetricValues
  actual: (number | null)[]
  predicted: number[]
  timestamps: string[]
  lower_bound: number[] | null
  upper_bound: number[] | null
  training_seconds: number
  prediction_seconds: number
  interval_metrics: MetricValues
}

export interface HorizonMetric {
  horizon: number
  observations: number
  mae: number | null
  rmse: number | null
}

export interface BacktestModelResult {
  model_name: string
  mode: BacktestMode
  completed_folds: number
  total_predictions: number
  mean_metrics: MetricValues
  std_metrics: MetricValues
  pooled_metrics: MetricValues
  horizon_metrics: HorizonMetric[]
  folds: BacktestFold[]
  total_training_seconds: number
  total_prediction_seconds: number
  total_seconds: number
}

export interface LeaderboardEntry {
  model: string
  rmse: number
  mae: number | null
  smape: number | null
  mean_fold_rmse: number | null
  rmse_stability: number | null
  skill_score: number | null
  folds: number
  predictions: number
  training_seconds: number
  prediction_seconds: number
  rank: number
}

export interface BacktestResponse {
  configuration: BacktestConfig
  baseline: string | null
  successful_models: number
  failed_models: Record<string, string>
  leaderboard: LeaderboardEntry[]
  results: Record<string, BacktestModelResult>
  total_seconds: number
}
