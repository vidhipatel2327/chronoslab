import type {
  RegisteredModel,
  RegistryFilters,
  RegisteredForecastResponse,
} from '../types/registry'

import {
  downloadExperimentFile,
} from './experiments'

export function formatArtifactSize(
  bytes: number,
): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '—'
  }

  if (bytes < 1024) {
    return `${bytes.toLocaleString()} B`
  }

  if (bytes < 1024 ** 2) {
    return `${(bytes / 1024).toFixed(2)} KiB`
  }

  if (bytes < 1024 ** 3) {
    return `${(bytes / 1024 ** 2).toFixed(2)} MiB`
  }

  return `${(bytes / 1024 ** 3).toFixed(2)} GiB`
}

export function registryMetric(
  record: RegisteredModel,
  metric: string,
): number | null {
  const value = record.metrics[metric]

  return typeof value === 'number' &&
    Number.isFinite(value)
    ? value
    : null
}

export function summarizeRegistry(
  records: RegisteredModel[],
) {
  return {
    versions: records.length,

    uniqueNames: new Set(
      records.map((record) => record.name),
    ).size,

    active: records.filter(
      (record) => record.status === 'active',
    ).length,

    archived: records.filter(
      (record) => record.status === 'archived',
    ).length,

    algorithms: new Set(
      records.map((record) => record.model_type),
    ).size,

    artifactBytes: records.reduce(
      (sum, record) =>
        sum + record.artifact_bytes,
      0,
    ),
  }
}

export function filterRegistry(
  records: RegisteredModel[],
  filters: RegistryFilters,
): RegisteredModel[] {
  const search = filters.search.trim().toLowerCase()

  const filtered = records.filter((record) => {
    const searchable = [
      record.name,
      record.model_type,
      record.id,
      record.experiment_id ?? '',
      record.artifact_hash,
      `v${record.version}`,
    ].join(' ').toLowerCase()

    return (
      (!search || searchable.includes(search)) &&
      (
        filters.status === 'all' ||
        record.status === filters.status
      ) &&
      (
        filters.algorithm === 'all' ||
        record.model_type === filters.algorithm
      )
    )
  })

  return filtered.sort((a, b) => {
    switch (filters.sort) {
      case 'oldest':
        return a.created_at.localeCompare(b.created_at)

      case 'name':
        return a.name.localeCompare(b.name) ||
          b.version - a.version

      case 'version':
        return b.version - a.version

      case 'size':
        return b.artifact_bytes - a.artifact_bytes

      case 'rmse': {
        const first = registryMetric(a, 'rmse')
        const second = registryMetric(b, 'rmse')

        if (first === null && second === null) return 0
        if (first === null) return 1
        if (second === null) return -1

        return first - second
      }

      default:
        return b.created_at.localeCompare(a.created_at)
    }
  })
}

export function getVersionHistory(
  records: RegisteredModel[],
  name: string,
): RegisteredModel[] {
  return records
    .filter((record) => record.name === name)
    .sort((a, b) => b.version - a.version)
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

function exportCsv(
  filename: string,
  rows: unknown[][],
) {
  const content = rows
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n')

  downloadExperimentFile(
    filename,
    content,
    'text/csv;charset=utf-8',
  )
}

export function exportRegistry(
  records: RegisteredModel[],
) {
  exportCsv(
    'chronoslab-model-registry.csv',
    [
      [
        'id',
        'name',
        'version',
        'algorithm',
        'status',
        'artifact_bytes',
        'artifact_hash',
        'experiment_id',
        'rmse',
        'mae',
        'created_at',
      ],
      ...records.map((record) => [
        record.id,
        record.name,
        record.version,
        record.model_type,
        record.status,
        record.artifact_bytes,
        record.artifact_hash,
        record.experiment_id,
        registryMetric(record, 'rmse'),
        registryMetric(record, 'mae'),
        record.created_at,
      ]),
    ],
  )
}

export function exportModelMetadata(
  record: RegisteredModel,
) {
  downloadExperimentFile(
    `chronoslab-model-${record.id}.json`,
    JSON.stringify(record, null, 2),
    'application/json',
  )
}

export function exportRegisteredForecast(
  result: RegisteredForecastResponse,
) {
  const forecast = result.forecast

  exportCsv(
    'chronoslab-registered-forecast.csv',
    [
      [
        'model_id',
        'algorithm',
        'observation',
        'timestamp',
        'prediction',
        'lower_bound',
        'upper_bound',
      ],
      ...forecast.predictions.map(
        (prediction, index) => [
          result.registered_model_id,
          forecast.model_name,
          index + 1,
          forecast.timestamps[index] ?? null,
          prediction,
          forecast.lower_bound?.[index] ?? null,
          forecast.upper_bound?.[index] ?? null,
        ],
      ),
    ],
  )
}
