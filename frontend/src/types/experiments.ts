export type ExperimentStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'

export type ExperimentMetric =
  | 'rmse'
  | 'mae'
  | 'mse'
  | 'mape'
  | 'smape'
  | 'mase'

export interface ExperimentRecord {
  id: string
  name: string
  model_name: string

  dataset_name: string
  dataset_hash: string

  status: ExperimentStatus

  configuration: Record<string, unknown>
  metrics: Record<string, unknown>
  environment: Record<string, unknown>

  notes: string
  error: string | null

  duration_seconds: number | null

  created_at: string
  updated_at: string
}

export interface ExperimentComparisonRequest {
  experiment_ids: string[]
  metric: ExperimentMetric
}

export interface ExperimentComparisonItem {
  id: string
  name: string
  model: string
  dataset_hash: string
  metric: ExperimentMetric
  value: number
  duration_seconds: number | null
}

export interface ExperimentComparisonResponse {
  metric: ExperimentMetric
  results: ExperimentComparisonItem[]
}

export interface ExperimentFilters {
  status?: ExperimentStatus
  limit?: number
}
