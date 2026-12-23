import type { DatasetSelection } from './datasets'
import type { ModelSelection } from './forecasting'

export interface ExplanationConfig {
  background_size: number
  sample_size: number
  permutation_repeats: number
  random_seed: number
}

export interface ExplainabilityRequest
  extends DatasetSelection {
  model: ModelSelection
  explanation: ExplanationConfig
  include_permutation: boolean
  permutation_observations: number
}

export interface GlobalShapImportance {
  feature: string
  mean_absolute_shap: number
}

export interface FeatureContribution {
  feature: string
  value: number
  contribution: number
}

export interface LocalExplanation {
  prediction: number
  base_value: number
  contributions: FeatureContribution[]
  reconstruction_error: number
  method: string
}

export interface ShapResult {
  model: string
  method: string
  samples: number
  background_samples: number
  feature_count: number
  feature_space: string
  global_importance: GlobalShapImportance[]
  local_explanations: LocalExplanation[]
  maximum_reconstruction_error: number
}

export interface PermutationFeatureImportance {
  feature: string
  importance: number
  standard_deviation: number
}

export interface PermutationResult {
  model: string
  method: string
  scoring: string
  observations: number
  repeats: number
  importance: PermutationFeatureImportance[]
}

export interface ExplainabilityResponse {
  model: string
  scope: string
  shap: ShapResult
  permutation: PermutationResult | null
  interpretation: string
}
