import type { DatasetSelection } from './datasets'

export type ModelFamily =
  | 'statistical'
  | 'machine_learning'
  | 'deep_learning'

export interface ModelSelection {
  family: ModelFamily
  parameters: Record<string, unknown>
}

export interface ForecastRequest extends DatasetSelection {
  model: ModelSelection
  forecast: {
    horizon: number
    seasonal_period: number
    confidence_level?: number
    moving_average_window?: number
  }
  evaluate: boolean
  experiment_name: string
  register_model: boolean
}

export interface HistoricalSeries {
  timestamps: string[]
  values: (number | null)[]
}

export interface ForecastExperiment {
  id: string
  name: string
  model_name: string
  status: string
  metrics: Record<string, number | null>
  duration_seconds: number | null
}

export interface RegisteredForecastModel {
  id: string
  name: string
  version: number
  model_type: string
  artifact_bytes: number
  status: string
}

export interface ForecastResult {
  model_name: string
  horizon: number
  predictions: number[]
  timestamps: string[]
  lower_bound: number[] | null
  upper_bound: number[] | null
  confidence_level: number | null
  interval_method: string | null
  training_seconds: number
  prediction_seconds: number
  training_observations: number
  metadata: Record<string, unknown>
}

export interface ForecastResponse {
  mode: 'future' | 'holdout'
  forecast: ForecastResult
  history: HistoricalSeries
  actual: HistoricalSeries | null
  experiment: ForecastExperiment | null
  registered_model: RegisteredForecastModel | null
}
