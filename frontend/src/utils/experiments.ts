import type {
  ExperimentRecord,
  ExperimentMetric,
  ExperimentStatus,
} from '../types/experiments'

export const EXPERIMENT_METRICS: ExperimentMetric[] = [
  'rmse',
  'mae',
  'mse',
  'mape',
  'smape',
  'mase',
]

export const EXPERIMENT_STATUSES: ExperimentStatus[] = [
  'pending',
  'running',
  'completed',
  'failed',
  'cancelled',
]

export type ExperimentSort =
  | 'newest'
  | 'oldest'
  | 'name'
  | 'rmse'
  | 'mae'
  | 'duration'

export function numericMetric(
  record: ExperimentRecord,
  metric: string,
): number | null {
  const value = record.metrics[metric]

  return typeof value === 'number' &&
    Number.isFinite(value)
    ? value
    : null
}

export function formatMetric(
  value: unknown,
  digits = 3,
): string {
  return typeof value === 'number' &&
    Number.isFinite(value)
    ? value.toFixed(digits)
    : '—'
}

export function formatDuration(
  seconds: number | null,
): string {
  if (
    seconds === null ||
    !Number.isFinite(seconds)
  ) {
    return '—'
  }

  return seconds < 60
    ? `${seconds.toFixed(3)}s`
    : `${Math.floor(seconds / 60)}m ${(seconds % 60).toFixed(1)}s`
}

export function formatExperimentDate(
  value: string,
): string {
  const normalized =
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? value
      : `${value}Z`

  const date = new Date(normalized)

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString()
}

export function experimentCompatibilityKey(
  record: ExperimentRecord,
): string {
  return JSON.stringify([
    record.dataset_hash,
    record.configuration.horizon ?? null,
    record.configuration.seasonal_period ?? null,
  ])
}

export function comparisonIssue(
  records: ExperimentRecord[],
  metric: ExperimentMetric,
): string | null {
  if (records.length < 2) {
    return 'Select at least two experiments.'
  }

  if (records.length > 100) {
    return 'Select no more than 100 experiments.'
  }

  if (
    records.some(
      (record) => record.status !== 'completed',
    )
  ) {
    return 'Only completed experiments can be compared.'
  }

  if (
    records.some(
      (record) => numericMetric(record, metric) === null,
    )
  ) {
    return 'Every selected experiment must contain the selected metric.'
  }

  if (
    new Set(
      records.map(experimentCompatibilityKey),
    ).size !== 1
  ) {
    return 'Selected experiments use different dataset fingerprints or evaluation settings.'
  }

  return null
}

export function filterExperiments(
  records: ExperimentRecord[],
  options: {
    search: string
    status: string
    model: string
    dataset: string
    sort: ExperimentSort
  },
): ExperimentRecord[] {
  const search = options.search.trim().toLowerCase()

  const filtered = records.filter((record) => {
    const searchable = [
      record.name,
      record.model_name,
      record.dataset_name,
      record.id,
      record.notes,
      record.status,
    ].join(' ').toLowerCase()

    return (
      (!search || searchable.includes(search)) &&
      (
        options.status === 'all' ||
        record.status === options.status
      ) &&
      (
        options.model === 'all' ||
        record.model_name === options.model
      ) &&
      (
        options.dataset === 'all' ||
        record.dataset_name === options.dataset
      )
    )
  })

  return filtered.sort((a, b) => {
    switch (options.sort) {
      case 'oldest':
        return a.created_at.localeCompare(b.created_at)

      case 'name':
        return a.name.localeCompare(b.name)

      case 'rmse':
        return compareNullable(
          numericMetric(a, 'rmse'),
          numericMetric(b, 'rmse'),
        )

      case 'mae':
        return compareNullable(
          numericMetric(a, 'mae'),
          numericMetric(b, 'mae'),
        )

      case 'duration':
        return compareNullable(
          a.duration_seconds,
          b.duration_seconds,
        )

      default:
        return b.created_at.localeCompare(a.created_at)
    }
  })
}

function compareNullable(
  a: number | null,
  b: number | null,
): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1

  return a - b
}

export function summarizeExperiments(
  records: ExperimentRecord[],
) {
  const completed = records.filter(
    (record) => record.status === 'completed',
  )

  const rmseValues = completed
    .map((record) => numericMetric(record, 'rmse'))
    .filter((value): value is number => value !== null)

  return {
    total: records.length,
    completed: completed.length,

    failed: records.filter(
      (record) => record.status === 'failed',
    ).length,

    models: new Set(
      records.map((record) => record.model_name),
    ).size,

    lowestRecordedRmse: rmseValues.length
      ? Math.min(...rmseValues)
      : null,
  }
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined
    ? ''
    : String(value)

  if (
    typeof value === 'string' &&
    /^[\s]*[=+\-@]/.test(text)
  ) {
    text = `'${text}`
  }

  return `"${text.replaceAll('"', '""')}"`
}

export function downloadExperimentFile(
  filename: string,
  content: string,
  type: string,
) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)

  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000,
  )
}

export function exportExperimentHistory(
  records: ExperimentRecord[],
) {
  const headers = [
    'id',
    'name',
    'model',
    'dataset',
    'dataset_hash',
    'status',
    'rmse',
    'mae',
    'mse',
    'mape',
    'smape',
    'mase',
    'r2',
    'duration_seconds',
    'created_at',
    'updated_at',
  ]

  const rows = records.map((record) => [
    record.id,
    record.name,
    record.model_name,
    record.dataset_name,
    record.dataset_hash,
    record.status,
    numericMetric(record, 'rmse'),
    numericMetric(record, 'mae'),
    numericMetric(record, 'mse'),
    numericMetric(record, 'mape'),
    numericMetric(record, 'smape'),
    numericMetric(record, 'mase'),
    numericMetric(record, 'r2'),
    record.duration_seconds,
    record.created_at,
    record.updated_at,
  ])

  const csv = [headers, ...rows]
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n')

  downloadExperimentFile(
    'chronoslab-experiment-history.csv',
    csv,
    'text/csv;charset=utf-8',
  )
}

export function exportExperimentJson(
  record: ExperimentRecord,
) {
  downloadExperimentFile(
    `chronoslab-experiment-${record.id}.json`,
    JSON.stringify(record, null, 2),
    'application/json',
  )
}
