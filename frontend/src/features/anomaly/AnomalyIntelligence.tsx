import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useResultScroll } from '../../hooks/useResultScroll'
import type { FormEvent } from 'react'

import {
  Activity,
  Play,
  LoaderCircle,
  SlidersHorizontal,
} from 'lucide-react'

import {
  useDatasets,
  useDatasetProfile,
} from '../../hooks/useDatasets'

import { useWorkspace } from '../../stores/workspace'
import { useJob } from '../../hooks/useJob'

import { anomalyApi } from '../../api/anomaly'
import { getErrorMessage } from '../../api/client'

import {
  defaultAnomalyConfig,
} from '../../utils/anomaly'

import {
  NumericField,
} from '../../components/ui/ModelConfiguration'

import {
  JobProgress,
} from '../../components/feedback/JobProgress'

import {
  AnomalyConfiguration,
} from './AnomalyConfiguration'

import {
  AnomalyResults,
} from './AnomalyResults'

import type {
  AnomalyResponse,
  AnomalyRequest,
} from '../../types/anomaly'

export function AnomalyIntelligence() {
  const workspace = useWorkspace()
  const datasets = useDatasets()
  const profile = useDatasetProfile(workspace.datasetId)

  const [config, setConfig] = useState(
    defaultAnomalyConfig,
  )

  const [historyLimit, setHistoryLimit] = useState(1440)
  const [jobId, setJobId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const job = useJob<AnomalyResponse>(jobId)

  const outputRef = useResultScroll(
    job.data?.status === 'completed'
      ? job.data.id
      : null,
  )

  const active = submitting || Boolean(
    jobId &&
    !job.isError &&
    (
      !job.data ||
      ['pending', 'running'].includes(job.data.status)
    ),
  )

  const selectedDataset = datasets.data?.find(
    (item) => item.id === workspace.datasetId,
  )

  const timestamp =
    workspace.timestampColumn ||
    profile.data?.timestamp?.column ||
    ''

  const target =
    workspace.targetColumn ||
    profile.data?.numeric_columns[0] ||
    ''

  const frequency =
    workspace.frequency ||
    profile.data?.timestamp?.inferred_frequency ||
    ''

  const available = Math.min(
    historyLimit,
    selectedDataset?.rows ?? historyLimit,
  )

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (active) return

    setError('')

    if (!workspace.datasetId || !timestamp || !target) {
      setError(
        'Select a dataset, timestamp and numeric target.',
      )
      return
    }

    if (timestamp === target) {
      setError(
        'Timestamp and target columns must differ.',
      )
      return
    }

    if (available < 30) {
      setError(
        'At least 30 observations are required.',
      )
      return
    }

    const methods = config.method === 'ensemble'
      ? config.ensemble_methods
      : [config.method]

    if (config.method === 'ensemble') {
      if (!methods.length) {
        setError(
          'Select at least one ensemble method.',
        )
        return
      }

      if (config.minimum_votes > methods.length) {
        setError(
          'Minimum votes cannot exceed selected methods.',
        )
        return
      }
    }

    if (
      (
        methods.includes('rolling_zscore') ||
        methods.includes('cusum')
      ) &&
      config.rolling_window >= available
    ) {
      setError(
        'The rolling window must be smaller than the analysis window.',
      )
      return
    }

    if (
      methods.includes('local_outlier_factor') &&
      config.n_neighbors >= available
    ) {
      setError(
        'Nearest neighbors must be fewer than available observations.',
      )
      return
    }

    const payload: AnomalyRequest = {
      dataset_id: workspace.datasetId,
      timestamp_column: timestamp,
      target_column: target,
      frequency: frequency || null,
      history_limit: historyLimit,
      anomaly: config,
    }

    setSubmitting(true)

    try {
      const submitted = await anomalyApi.submit(payload)
      setJobId(submitted.id)
    } catch (error) {
      setError(getErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="workspace">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            INTELLIGENCE / ANOMALY DETECTION
          </div>

          <h1>Anomaly Intelligence</h1>

          <p>
            Discover unusual observations, statistical
            deviations and structural changes.
          </p>
        </div>
      </div>

      <div className="forecast-layout">
        <article className="panel forecast-configuration">
          <div className="panel-heading">
            <div>
              <h2>Detection configuration</h2>
              <p>Dataset and algorithm parameters</p>
            </div>

            <SlidersHorizontal size={20} />
          </div>

          {!workspace.datasetId && (
            <div className="batch2-note">
              <strong>Start with a dataset</strong>
              <p>
                Upload your own historical data or
                choose a demonstration dataset.
              </p>
              <Link to="/datasets">
                Open Data Explorer
              </Link>
            </div>
          )}

          <form onSubmit={(event) => void submit(event)}>
            <fieldset disabled={active}>
              <div className="form-section">
                <h3>01 / Dataset selection</h3>

                <label className="field">
                  <span>Dataset</span>

                  <select
                    required
                    value={workspace.datasetId ?? ''}
                    onChange={(event) =>
                      workspace.selectDataset(
                        event.target.value || null,
                      )
                    }
                  >
                    <option value="">Select dataset</option>

                    {datasets.data?.map((dataset) => (
                      <option
                        key={dataset.id}
                        value={dataset.id}
                      >
                        {dataset.name}
                      </option>
                    ))}
                  </select>
                </label>

                {datasets.isError && (
                  <p className="error-banner">
                    {getErrorMessage(datasets.error)}
                  </p>
                )}

                {profile.isError && (
                  <p className="error-banner">
                    {getErrorMessage(profile.error)}
                  </p>
                )}

                <div className="form-grid">
                  <label className="field">
                    <span>Timestamp column</span>

                    <select
                      required
                      value={timestamp}
                      onChange={(event) =>
                        workspace.setTimestampColumn(
                          event.target.value,
                        )
                      }
                    >
                      <option value="">Select column</option>

                      {selectedDataset?.column_names.map(
                        (column) => (
                          <option key={column} value={column}>
                            {column}
                          </option>
                        ),
                      )}
                    </select>
                  </label>

                  <label className="field">
                    <span>Target variable</span>

                    <select
                      required
                      value={target}
                      onChange={(event) =>
                        workspace.setTargetColumn(
                          event.target.value,
                        )
                      }
                    >
                      <option value="">Select target</option>

                      {profile.data?.numeric_columns.map(
                        (column) => (
                          <option key={column} value={column}>
                            {column}
                          </option>
                        ),
                      )}
                    </select>
                  </label>

                  <label className="field">
                    <span>Frequency</span>

                    <input
                      type="text"
                      value={frequency}
                      onChange={(event) =>
                        workspace.setFrequency(
                          event.target.value,
                        )
                      }
                    />
                  </label>

                  <NumericField
                    label="History observations"
                    value={historyLimit}
                    min={30}
                    max={50000}
                    onChange={setHistoryLimit}
                  />
                </div>

                {selectedDataset && (
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={selectedDataset.rows < 30}
                    onClick={() =>
                      setHistoryLimit(
                        Math.min(
                          selectedDataset.rows,
                          50000,
                        ),
                      )
                    }
                  >
                    Use full dataset
                    {' '}
                    (up to 50,000 rows)
                  </button>
                )}
              </div>

              <div className="form-section">
                <h3>02 / Detection engine</h3>

                <AnomalyConfiguration
                  config={config}
                  onChange={setConfig}
                />
              </div>
            </fieldset>

            {error && (
              <div
                className="error-banner"
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              className="primary-button execute-button"
              type="submit"
              disabled={
                active ||
                !workspace.datasetId ||
                !profile.data
              }
            >
              {active
                ? <LoaderCircle className="spinner" size={18} />
                : <Play size={18} />}

              {active
                ? 'Analyzing observations...'
                : 'Execute anomaly detection'}
            </button>
          </form>
        </article>

        <section
          className="forecast-output"
          ref={outputRef}
          aria-label="Analysis results"
        >
          {job.data && (
            <JobProgress job={job.data} />
          )}

          {job.isError && (
            <div className="error-banner">
              {getErrorMessage(job.error)}

              <button
                className="secondary-button"
                onClick={() => void job.refetch()}
              >
                Retry status
              </button>
            </div>
          )}

          {job.data?.status === 'completed' &&
            job.data.result && (
              <AnomalyResults
                key={job.data.id}
                result={job.data.result}
              />
            )}

          {!jobId && (
            <article className="panel explorer-empty">
              <Activity size={48} />

              <h2>Anomaly intelligence awaits</h2>

              <p>
                Select a dataset and configure a detection
                algorithm to investigate unusual observations
                and changes in temporal behavior.
              </p>
            </article>
          )}
        </section>
      </div>
    </div>
  )
}
