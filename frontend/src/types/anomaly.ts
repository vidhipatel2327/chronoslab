import type { DatasetSelection } from './datasets'

export type AnomalyMethod =
  | 'zscore'
  | 'modified_zscore'
  | 'iqr'
  | 'rolling_zscore'
  | 'isolation_forest'
  | 'local_outlier_factor'
  | 'cusum'
  | 'ensemble'

export interface AnomalyConfig {
  method: AnomalyMethod
  threshold: number
  contamination: number
  rolling_window: number
  iqr_multiplier: number
  n_estimators: number
  n_neighbors: number
  cusum_drift: number
  cusum_threshold: number
  random_seed: number
  ensemble_methods: AnomalyMethod[]
  minimum_votes: number
}

export interface AnomalyRequest extends DatasetSelection {
  anomaly: AnomalyConfig
}

export interface AnomalyPoint {
  position: number
  timestamp: string
  value: number
  score: number
  severity: string
  methods: string[]
}

export interface AnomalyDetection {
  method: AnomalyMethod
  observations: number
  evaluated_observations: number
  anomaly_count: number
  anomaly_percentage: number
  labels: boolean[]
  scores: number[]
  valid_mask: boolean[]
  anomalies: AnomalyPoint[]
  execution_seconds: number
  metadata: {
    methods: string[]
    detection_counts: Record<string, number>
    analysis_mode: string
  }
}

export interface AnomalyResponse {
  history: {
    timestamps: string[]
    values: (number | null)[]
  }
  observed_mask: boolean[]
  imputed_observations: number
  detection: AnomalyDetection
}
