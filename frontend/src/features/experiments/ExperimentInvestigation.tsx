import {
  Activity,
  Code2,
  Cpu,
  Database,
  Download,
  FlaskConical,
  X,
} from 'lucide-react'

import type {
  ExperimentRecord,
} from '../../types/experiments'

import {
  exportExperimentJson,
  formatDuration,
  formatExperimentDate,
  formatMetric,
} from '../../utils/experiments'

import { modelLabel } from '../../utils/models'
import { ExperimentStatus } from './ExperimentStatus'

const METRIC_DETAILS = [
  ['mae', 'Mean absolute error'],
  ['mse', 'Mean squared error'],
  ['rmse', 'Root mean squared error'],
  ['mape', 'Mean absolute percentage error'],
  ['smape', 'Symmetric mean absolute percentage error'],
  ['r2', 'Coefficient of determination'],
  ['mase', 'Mean absolute scaled error'],
  ['mean_error', 'Mean prediction error'],
]

function displayValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '—'
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

function MetadataRows({
  values,
}: {
  values: [string, unknown][]
}) {
  return (
    <div className="experiment-metadata">
      {values.map(([label, value]) => (
        <div
          className="experiment-metadata-row"
          key={label}
        >
          <span>{label}</span>
          <strong>{displayValue(value)}</strong>
        </div>
      ))}
    </div>
  )
}

export function ExperimentInvestigation({
  record,
  onClose,
}: {
  record: ExperimentRecord
  onClose: () => void
}) {
  const packages = record.environment.packages

  const packageEntries =
    packages &&
    typeof packages === 'object' &&
    !Array.isArray(packages)
      ? Object.entries(packages)
      : []

  return (
    <section className="experiment-panel">
      <div className="experiment-panel-heading">
        <div>
          <h2>Experiment investigation</h2>
          <p>Reproducibility and execution intelligence</p>
        </div>

        <button
          type="button"
          className="experiment-icon-button"
          aria-label="Close experiment investigation"
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </div>

      <div className="experiment-detail-title">
        <FlaskConical size={24} />

        <div>
          <h3>{record.name}</h3>
          <p>{modelLabel(record.model_name)}</p>
        </div>

        <ExperimentStatus status={record.status} />
      </div>

      <MetadataRows
        values={[
          ['Experiment ID', record.id],
          ['Created', formatExperimentDate(record.created_at)],
          ['Updated', formatExperimentDate(record.updated_at)],
          ['Execution duration', formatDuration(record.duration_seconds)],
        ]}
      />

      <div className="experiment-detail-section">
        <h3>
          <Activity size={18} />
          Evaluation metrics
        </h3>

        <div className="experiment-detail-metrics">
          {METRIC_DETAILS.map(([key, label]) => (
            <div
              className="experiment-detail-metric"
              key={key}
            >
              <span>{key.toUpperCase()}</span>
              <strong>{formatMetric(record.metrics[key])}</strong>
              <small>{label}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="experiment-detail-section">
        <h3>
          <Database size={18} />
          Dataset provenance
        </h3>

        <MetadataRows
          values={[
            ['Dataset', record.dataset_name],
            ['SHA-256 fingerprint', record.dataset_hash],
            ['Forecast horizon', record.configuration.horizon],
            ['Seasonal period', record.configuration.seasonal_period],
            ['Target variable', record.configuration.target_column],
            ['History limit', record.configuration.history_limit],
          ]}
        />

        <p className="experiment-information">
          Matching dataset fingerprints and evaluation
          settings are required for backend comparisons.
        </p>
      </div>

      <div className="experiment-detail-section">
        <h3>
          <Code2 size={18} />
          Experiment configuration
        </h3>

        <pre className="experiment-json">
          {JSON.stringify(record.configuration, null, 2)}
        </pre>
      </div>

      <div className="experiment-detail-section">
        <h3>
          <Cpu size={18} />
          Execution environment
        </h3>

        <MetadataRows
          values={[
            ['Python', record.environment.python],
            ['Platform', record.environment.platform],
            ['Architecture', record.environment.architecture],
          ]}
        />

        {packageEntries.length > 0 && (
          <details className="experiment-package-details">
            <summary>
              Installed package versions
              ({packageEntries.length})
            </summary>

            <MetadataRows values={packageEntries} />
          </details>
        )}
      </div>

      {record.notes && (
        <div className="experiment-detail-section">
          <h3>Experiment notes</h3>
          <p>{record.notes}</p>
        </div>
      )}

      {record.error && (
        <div className="experiment-error">
          <strong>Execution error</strong>
          <p>{record.error}</p>
        </div>
      )}

      <button
        type="button"
        className="experiment-secondary-button"
        onClick={() => exportExperimentJson(record)}
      >
        <Download size={16} />
        Export complete experiment JSON
      </button>
    </section>
  )
}
