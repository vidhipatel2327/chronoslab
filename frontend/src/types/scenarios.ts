import type { DatasetSelection } from './datasets'
import type { ModelSelection } from './forecasting'

export type ScenarioOperation =
  | 'percentage'
  | 'absolute'
  | 'replace'

export interface ScenarioConfig {
  name: string
  operation: ScenarioOperation
  magnitude: number
  affected_observations: number
}

export interface ScenarioRequest
  extends DatasetSelection {
  model: ModelSelection
  scenarios: ScenarioConfig[]
  horizon: number
}

export interface SensitivityRequest
  extends DatasetSelection {
  model: ModelSelection
  magnitudes: number[]
  affected_observations: number
  horizon: number
}

export interface ScenarioResult {
  scenario: ScenarioConfig
  predictions: number[]
  difference: number[]
  mean_prediction: number
  mean_change: number
  maximum_absolute_change: number
  percentage_change: number | null
}

export interface ScenarioResponse {
  model: string
  mode: string
  horizon: number
  timestamps: string[]
  baseline: number[]
  scenarios: ScenarioResult[]
  interpretation: string
}

export interface SensitivityPoint {
  input_change_percentage: number
  forecast_mean: number
  forecast_change: number
  forecast_change_percentage: number | null
}

export interface SensitivityResponse {
  model: string
  horizon: number
  affected_observations: number
  baseline_mean: number
  sensitivity: SensitivityPoint[]
  interpretation: string
}
