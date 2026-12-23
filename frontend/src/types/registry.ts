import type {
  ForecastResult,
  RegisteredForecastModel,
} from './forecasting'

export interface RegisteredModel
  extends RegisteredForecastModel {
  experiment_id: string | null
  artifact_path: string
  artifact_hash: string
  configuration: Record<string, unknown>
  metrics: Record<string, unknown>
  environment: Record<string, unknown>
  created_at: string
}

export interface ArtifactVerification {
  model_id: string
  integrity_verified: boolean
}

export interface RegisteredForecastRequest {
  horizon: number
}

export interface RegisteredForecastResponse {
  registered_model_id: string
  mode: 'registered_model'
  forecast: ForecastResult
}

export type RegistrySort =
  | 'newest'
  | 'oldest'
  | 'name'
  | 'version'
  | 'size'
  | 'rmse'

export interface RegistryFilters {
  search: string
  status: string
  algorithm: string
  sort: RegistrySort
}
