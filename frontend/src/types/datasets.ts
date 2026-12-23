export interface Dataset {
  id: string
  name: string
  filename: string
  format: string
  rows: number
  columns: number
  column_names: string[]
  size_bytes: number
  sha256: string
  created_at: string
}

export interface DatasetPreview {
  dataset_id: string
  columns: string[]
  total_rows: number
  offset: number
  returned_rows: number
  rows: Record<string, unknown>[]
}

export interface SampleDataset {
  id: string
  filename: string
  name: string
  description: string
  available: boolean
  synthetic: boolean
}

export interface DatasetSelection {
  dataset_id: string
  timestamp_column: string
  target_column: string
  frequency: string | null
  history_limit: number
}

export interface ColumnProfile {
  name: string
  dtype: string
  total_count: number
  non_null_count: number
  missing_count: number
  missing_percentage: number
  unique_count: number
  is_numeric: boolean
  is_datetime: boolean
  minimum: number | null
  maximum: number | null
  mean: number | null
  median: number | null
  standard_deviation: number | null
  variance: number | null
  skewness: number | null
  kurtosis: number | null
  quantile_25: number | null
  quantile_75: number | null
  sample_values: unknown[]
}

export interface TimestampProfile {
  column: string
  start_date: string | null
  end_date: string | null
  inferred_frequency: string | null
  is_regular: boolean
  is_sorted: boolean
  duplicate_timestamps: number
  invalid_timestamps: number
}

export interface DatasetProfile {
  dataset_name: string
  row_count: number
  column_count: number
  memory_bytes: number
  duplicate_rows: number
  missing_cells: number
  missing_percentage: number
  numeric_columns: string[]
  categorical_columns: string[]
  datetime_columns: string[]
  columns: ColumnProfile[]
  timestamp: TimestampProfile | null
  quality_score: number
  warnings: string[]
}

export interface CorrelationResult {
  method: string
  columns: string[]
  matrix: (number | null)[][]
}

export interface DistributionResult {
  column: string
  count: number
  mean: number
  median: number
  standard_deviation: number
  minimum: number
  maximum: number
  q1: number
  q3: number
  iqr: number
  lower_fence: number
  upper_fence: number
  outlier_count: number
  outlier_percentage: number
  histogram: {
    counts: number[]
    edges: number[]
  }
  normality: {
    test: string
    statistic: number | null
    p_value: number | null
    reject_normality: boolean | null
  } | null
}
