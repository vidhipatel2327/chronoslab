import { useEffect, useRef, useState } from 'react'

import {
  Database,
  ShieldCheck,
  ShieldAlert,
  Download,
  Cpu,
  Code2,
  Activity,
  Archive,
  Play,
  LoaderCircle,
  X,
} from 'lucide-react'

import {
  useArtifactVerification,
  useRegisteredForecast,
  useArchiveModel,
} from '../../hooks/useRegistry'

import { useJob } from '../../hooks/useJob'

import {
  JobProgress,
} from '../../components/feedback/JobProgress'

import {
  NumericField,
} from '../../components/ui/ModelConfiguration'

import {
  formatMetric,
  formatExperimentDate,
} from '../../utils/experiments'

import {
  formatArtifactSize,
  exportModelMetadata,
} from '../../utils/registry'

import { getErrorMessage } from '../../api/client'
import { modelLabel } from '../../utils/models'

import {
  RegistryVersionHistory,
} from './RegistryVersionHistory'

import {
  RegisteredForecastResults,
} from './RegisteredForecastResults'

import type {
  RegisteredModel,
  RegisteredForecastResponse,
} from '../../types/registry'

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

          <strong>
            {value == null
              ? '—'
              : typeof value === 'object'
                ? JSON.stringify(value)
                : String(value)}
          </strong>
        </div>
      ))}
    </div>
  )
}

export function RegistryInvestigation({
  model,
  records,
  onInspect,
  onClose,
}: {
  model: RegisteredModel
  records: RegisteredModel[]
  onInspect: (id: string) => void
  onClose: () => void
}) {
  const verification = useArtifactVerification()
  const forecast = useRegisteredForecast()
  const archive = useArchiveModel()

  const [horizon, setHorizon] = useState(24)

  const [jobId, setJobId] =
    useState<string | null>(null)

  const [confirmArchive, setConfirmArchive] =
    useState(false)

  const [error, setError] = useState('')

  const job = useJob<RegisteredForecastResponse>(
    jobId,
  )

  const running = forecast.isPending || Boolean(
    jobId &&
    !job.isError &&
    (
      !job.data ||
      !['completed', 'failed'].includes(
        job.data.status,
      )
    ),
  )

  const busy =
    running ||
    archive.isPending ||
    verification.isPending

  const archived = model.status !== 'active'

  const result =
    job.data?.status === 'completed'
      ? job.data.result
      : null

  const forecastResultRef =
    useRef<HTMLDivElement>(null)

  const forecastReady = Boolean(result)

  useEffect(() => {
    if (!forecastReady || !jobId) return

    const frame = requestAnimationFrame(() => {
      forecastResultRef.current?.scrollIntoView({
        behavior: window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches ? 'instant' : 'smooth',
        block: 'start',
      })
    })

    return () => cancelAnimationFrame(frame)
  }, [forecastReady, jobId])

  const packages = model.environment.packages

  const packageEntries =
    packages &&
    typeof packages === 'object' &&
    !Array.isArray(packages)
      ? Object.entries(packages)
      : []

  async function generateForecast() {
    setError('')

    if (busy || archived) return

    if (
      !Number.isInteger(horizon) ||
      horizon < 1 ||
      horizon > 1000
    ) {
      setError(
        'Forecast horizon must be an integer between 1 and 1000.',
      )
      return
    }

    try {
      const submitted = await forecast.mutateAsync({
        id: model.id,
        request: { horizon },
      })

      setJobId(submitted.id)
    } catch (error) {
      setError(getErrorMessage(error))
    }
  }

  async function archiveVersion() {
    if (!confirmArchive || busy || archived) return

    setError('')

    try {
      await archive.mutateAsync(model.id)
      setConfirmArchive(false)
    } catch (error) {
      setError(getErrorMessage(error))
    }
  }

  return (
    <>
      <section className="experiment-panel">
        <div className="experiment-panel-heading">
          <div>
            <h2>Model investigation</h2>
            <p>
              Model lifecycle and reproducibility intelligence
            </p>
          </div>

          <button
            type="button"
            className="experiment-icon-button"
            aria-label="Close model investigation"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>

        <div className="experiment-detail-title">
          <Database size={24} />

          <div>
            <h3>{model.name}</h3>
            <p>
              {modelLabel(model.model_type)}
              {' · '}Version {model.version}
            </p>
          </div>

          <span
            className={`experiment-status ${
              archived
                ? ''
                : 'experiment-status-completed'
            }`}
          >
            {model.status}
          </span>
        </div>

        <MetadataRows
          values={[
            ['Registered model ID', model.id],
            ['Associated experiment', model.experiment_id],
            ['Version', model.version],
            ['Created', formatExperimentDate(model.created_at)],
            ['Artifact size', formatArtifactSize(model.artifact_bytes)],
          ]}
        />

        <RegistryVersionHistory
          records={records}
          model={model}
          onInspect={onInspect}
        />

        <div className="experiment-detail-section">
          <h3>
            <ShieldCheck size={18} />
            Artifact integrity
          </h3>

          <MetadataRows
            values={[
              ['Artifact filename', model.artifact_path],
              ['SHA-256 fingerprint', model.artifact_hash],
              ['Artifact bytes', model.artifact_bytes.toLocaleString()],
            ]}
          />

          <div className="registry-action-row">
            <button
              type="button"
              className="experiment-secondary-button"
              disabled={busy}
              onClick={() =>
                verification.mutate(model.id)
              }
            >
              {verification.isPending
                ? <LoaderCircle size={16} className="spinner" />
                : <ShieldCheck size={16} />}

              {verification.isPending
                ? 'Verifying artifact...'
                : 'Verify artifact integrity'}
            </button>
          </div>

          {verification.data && (
            <div
              className={
                verification.data.integrity_verified
                  ? 'registry-integrity-success'
                  : 'experiment-error'
              }
              role="status"
            >
              {verification.data.integrity_verified
                ? <ShieldCheck size={19} />
                : <ShieldAlert size={19} />}

              <div>
                <strong>
                  {verification.data.integrity_verified
                    ? 'Artifact integrity verified'
                    : 'Artifact integrity verification failed'}
                </strong>

                <p>
                  {verification.data.integrity_verified
                    ? 'The artifact matched its stored SHA-256 fingerprint at verification time.'
                    : 'The artifact is missing or its fingerprint does not match.'}
                </p>
              </div>
            </div>
          )}

          {verification.isError && (
            <div className="experiment-error">
              {getErrorMessage(verification.error)}
            </div>
          )}

          <p className="experiment-information">
            ChronosLab checks artifact integrity before
            restoring a registered model. Only trusted,
            locally generated artifacts should be loaded.
            A matching fingerprint alone does not establish
            that an untrusted artifact is safe.
          </p>
        </div>

        <div className="experiment-detail-section">
          <h3>
            <Activity size={18} />
            Stored evaluation metrics
          </h3>

          <div className="experiment-detail-metrics">
            {[
              'rmse',
              'mae',
              'mse',
              'mape',
              'smape',
              'mase',
              'r2',
              'mean_error',
            ].map((metric) => (
              <div
                className="experiment-detail-metric"
                key={metric}
              >
                <span>{metric.toUpperCase()}</span>

                <strong>
                  {formatMetric(model.metrics[metric])}
                </strong>
              </div>
            ))}
          </div>

          <p className="experiment-information">
            These metrics belong to the original
            registered experiment and are not a new
            evaluation of the restored model.
          </p>
        </div>

        <div className="experiment-detail-section">
          <h3>
            <Code2 size={18} />
            Registered configuration
          </h3>

          <pre className="experiment-json">
            {JSON.stringify(model.configuration, null, 2)}
          </pre>
        </div>

        <div className="experiment-detail-section">
          <h3>
            <Cpu size={18} />
            Execution environment
          </h3>

          <MetadataRows
            values={[
              ['Python', model.environment.python],
              ['Platform', model.environment.platform],
              ['Architecture', model.environment.architecture],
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

        <button
          type="button"
          className="experiment-secondary-button"
          onClick={() =>
            exportModelMetadata(model)
          }
        >
          <Download size={16} />
          Export model metadata
        </button>
      </section>

      <section className="experiment-panel">
        <div className="experiment-panel-heading">
          <div>
            <h2>Forecast using registered model</h2>
            <p>Restore and reuse the saved forecasting engine</p>
          </div>

          <Play size={21} />
        </div>

        <div className="registry-forecast-controls">
          <NumericField
            label="Forecast horizon"
            value={horizon}
            min={1}
            max={1000}
            onChange={setHorizon}
          />

          <button
            type="button"
            className="primary-button"
            disabled={
              busy ||
              archived ||
              verification.data?.integrity_verified === false
            }
            onClick={() => void generateForecast()}
          >
            {running
              ? <LoaderCircle size={16} className="spinner" />
              : <Play size={16} />}

            {running
              ? 'Generating forecast...'
              : 'Generate registered forecast'}
          </button>
        </div>

        {archived && (
          <div className="experiment-notice">
            Archived models cannot generate new forecasts.
          </div>
        )}

        {verification.data?.integrity_verified === false && (
          <div className="experiment-error">
            Forecasting is disabled because artifact
            verification failed. Verify the artifact again
            after resolving the integrity issue.
          </div>
        )}

        {error && (
          <div className="experiment-error" role="alert">
            {error}
          </div>
        )}

        {job.data && (
          <JobProgress job={job.data} />
        )}

        {job.isError && (
          <div className="experiment-error">
            {getErrorMessage(job.error)}

            <button
              type="button"
              className="experiment-secondary-button"
              onClick={() => void job.refetch()}
            >
              Retry job status
            </button>
          </div>
        )}
      </section>

      {result && (
        <div
          ref={forecastResultRef}
          className="registry-investigation-anchor"
        >
          <RegisteredForecastResults result={result} />
        </div>
      )}

      <section className="experiment-panel">
        <div className="experiment-panel-heading">
          <div>
            <h2>Model lifecycle management</h2>
            <p>Manage the selected model version</p>
          </div>

          <Archive size={21} />
        </div>

        {archived ? (
          <div className="experiment-notice">
            This model version is archived.
            Its artifact and metadata are retained.
          </div>
        ) : (
          <>
            <p className="experiment-information">
              Archiving prevents future forecasts from
              this version without deleting its artifact.
              Other versions remain unchanged. The current
              API does not provide an unarchive operation.
            </p>

            {!confirmArchive ? (
              <button
                type="button"
                className="registry-danger-button"
                disabled={busy}
                onClick={() => {
                  setError('')
                  setConfirmArchive(true)
                }}
              >
                <Archive size={16} />
                Archive model version
              </button>
            ) : (
              <div className="registry-archive-confirmation">
                <strong>
                  Archive {model.name} v{model.version}?
                </strong>

                <p>
                  This version will no longer be available
                  for forecasting. This action cannot be
                  reversed through the current interface.
                </p>

                <div className="registry-action-row">
                  <button
                    type="button"
                    className="experiment-secondary-button"
                    disabled={archive.isPending}
                    onClick={() => setConfirmArchive(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="registry-danger-button"
                    disabled={busy}
                    onClick={() => void archiveVersion()}
                  >
                    {archive.isPending
                      ? 'Archiving...'
                      : 'Confirm archive'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {archive.isError && (
          <div className="experiment-error" role="alert">
            {getErrorMessage(archive.error)}
          </div>
        )}
      </section>
    </>
  )
}
