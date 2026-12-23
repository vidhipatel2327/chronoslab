import type {
  ModelSelection,
} from '../types/forecasting'

export function defaultExplainableModel(): ModelSelection {
  return {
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
  }
}
