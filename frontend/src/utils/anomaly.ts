import type {
  AnomalyConfig,
  AnomalyMethod,
} from '../types/anomaly'

export const ANOMALY_METHODS: {
  value: AnomalyMethod
  label: string
  description: string
}[] = [
  {
    value: 'zscore',
    label: 'Z-score',
    description: 'Detect deviations from the global mean.',
  },
  {
    value: 'modified_zscore',
    label: 'Modified Z-score',
    description: 'Robust detection using median absolute deviation.',
  },
  {
    value: 'iqr',
    label: 'Interquartile Range',
    description: 'Identify observations outside statistical fences.',
  },
  {
    value: 'rolling_zscore',
    label: 'Rolling Z-score',
    description: 'Detect deviations from local temporal patterns.',
  },
  {
    value: 'isolation_forest',
    label: 'Isolation Forest',
    description: 'Machine learning detection using randomized trees.',
  },
  {
    value: 'local_outlier_factor',
    label: 'Local Outlier Factor',
    description: 'Identify observations with unusual local density.',
  },
  {
    value: 'cusum',
    label: 'CUSUM Change-point',
    description: 'Detect cumulative changes in process behavior.',
  },
  {
    value: 'ensemble',
    label: 'Ensemble Voting',
    description: 'Combine multiple anomaly detection algorithms.',
  },
]

export function defaultAnomalyConfig(): AnomalyConfig {
  return {
    method: 'rolling_zscore',
    threshold: 3,
    contamination: 0.01,
    rolling_window: 48,
    iqr_multiplier: 1.5,
    n_estimators: 100,
    n_neighbors: 20,
    cusum_drift: 0.5,
    cusum_threshold: 5,
    random_seed: 42,
    ensemble_methods: [
      'zscore',
      'modified_zscore',
      'rolling_zscore',
      'isolation_forest',
    ],
    minimum_votes: 2,
  }
}

export function anomalyLabel(method: string): string {
  return ANOMALY_METHODS.find(
    (item) => item.value === method,
  )?.label ?? method
}
