import type { ForecastReportContext } from '../../types/reporting'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useResultScroll } from '../../hooks/useResultScroll'
import type { FormEvent } from 'react'

import {
  Play,
  ChartLine,
  SlidersHorizontal,
  LoaderCircle,
} from 'lucide-react'

import {
  useDatasets,
  useDatasetProfile,
} from '../../hooks/useDatasets'

import { useWorkspace } from '../../stores/workspace'
import { useJob } from '../../hooks/useJob'
import { forecastingApi } from '../../api/forecasting'
import { getErrorMessage } from '../../api/client'

import {
  ModelConfiguration,
  NumericField,
} from '../../components/ui/ModelConfiguration'

import { JobProgress } from '../../components/feedback/JobProgress'
import { ForecastResults } from './ForecastResults'

import type {
  ModelSelection,
  ForecastResponse,
  ForecastRequest,
} from '../../types/forecasting'

export function ForecastStudio() {
  const workspace = useWorkspace()
  const datasets = useDatasets()

  const profile = useDatasetProfile(workspace.datasetId)

  const [selection, setSelection] = useState<ModelSelection>({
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
  })

  const [horizon, setHorizon] = useState(24)
  const [seasonalPeriod, setSeasonalPeriod] = useState(24)
  const [confidence, setConfidence] = useState(0.95)
  const [movingWindow, setMovingWindow] = useState(12)
  const [evaluate, setEvaluate] = useState(true)
  const [registerModel, setRegisterModel] = useState(false)
  const [name, setName] = useState('Forecast experiment')

  const [reportContext, setReportContext] =
    useState<ForecastReportContext | null>(null)

  const [jobId, setJobId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const job = useJob<ForecastResponse>(jobId)

  const outputRef = useResultScroll(
    job.data?.status === 'completed'
      ? job.data.id
      : null,
  )

  const active = submitting || Boolean(
    jobId &&
    !job.isError &&
    (!job.data ||
      ['pending', 'running'].includes(job.data.status)),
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

  const selectedDataset = datasets.data?.find(
    (item) => item.id === workspace.datasetId,
  )

  const availableRows = Math.min(
    selectedDataset?.rows ?? 0,
    1440,
  )

  const inferred =
    profile.data?.timestamp?.inferred_frequency

  const suggestedPeriod =
    frequency === inferred && frequency === 'h'
      ? 24
      : frequency === inferred && frequency === 'D'
        ? 7
        : null

  const suggestedHorizon =
    suggestedPeriod === null
      ? null
      : Math.min(
          suggestedPeriod === 7 ? 14 : 24,
          Math.floor(availableRows / 5),
          availableRows - 30,
        )

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (active) return

    setError('')

    if (!workspace.datasetId || !timestamp || !target) {
      setError('Select a dataset, timestamp and numeric target.')
      return
    }

    if (timestamp === target) {
      setError('Timestamp and target columns must differ.')
      return
    }

    const available = Math.min(
      workspace.historyLimit,
      selectedDataset?.rows ?? workspace.historyLimit,
    )

    if (evaluate && available - horizon < 30) {
      setError(
        'The history window is too small for this holdout horizon.',
      )
      return
    }

    const payload: ForecastRequest = {
      dataset_id: workspace.datasetId,
      timestamp_column: timestamp,
      target_column: target,
      frequency: frequency || null,
      history_limit: workspace.historyLimit,
      model: selection,
      forecast: {
        horizon,
        seasonal_period: seasonalPeriod,
        confidence_level: confidence,
        moving_average_window: movingWindow,
      },
      evaluate,
      experiment_name: name,
      register_model: evaluate && registerModel,
    }

    const submittedContext: ForecastReportContext | null =
      selectedDataset
        ? {
            datasetName: selectedDataset.name,
            datasetFilename: selectedDataset.filename,
            datasetHash: selectedDataset.sha256,
            datasetRows: selectedDataset.rows,
            submittedAt: new Date().toISOString(),
            request: structuredClone(payload),
          }
        : null

    setSubmitting(true)

    try {
      const submitted = await forecastingApi.submit(payload)
      setReportContext(submittedContext)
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
            INTELLIGENCE / PREDICTIVE MODELING
          </div>
          <h1>Forecast Studio</h1>
          <p>
            Train, evaluate and compare predictive
            time-series models.
          </p>
        </div>
      </div>

      <div className="forecast-layout">
        <article className="panel forecast-configuration">
          <div className="panel-heading">
            <div>
              <h2>Experiment configuration</h2>
              <p>Dataset and forecasting parameters</p>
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
                      <option key={dataset.id} value={dataset.id}>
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
                        workspace.setTimestampColumn(event.target.value)
                      }
                    >
                      <option value="">Select column</option>
                      {selectedDataset?.column_names.map((column) => (
                        <option key={column} value={column}>
                          {column}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span>Target variable</span>
                    <select
                      required
                      value={target}
                      onChange={(event) =>
                        workspace.setTargetColumn(event.target.value)
                      }
                    >
                      <option value="">Select target</option>
                      {profile.data?.numeric_columns.map((column) => (
                        <option key={column} value={column}>
                          {column}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span>Frequency</span>
                    <input
                      type="text"
                      value={frequency}
                      placeholder="Automatic inference"
                      onChange={(event) =>
                        workspace.setFrequency(event.target.value)
                      }
                    />
                  </label>

                  <NumericField
                    label="History observations"
                    value={workspace.historyLimit}
                    min={30}
                    max={50000}
                    onChange={workspace.setHistoryLimit}
                  />
                </div>
              </div>

              <div className="form-section">
                <h3>02 / Forecasting engine</h3>

                <ModelConfiguration
                  selection={selection}
                  onChange={setSelection}
                />
              </div>

              <div className="form-section">
                <h3>03 / Forecast settings</h3>

                {suggestedPeriod !== null &&
                  suggestedHorizon !== null &&
                  suggestedHorizon > 0 &&
                  availableRows >= suggestedPeriod * 3 && (
                    <div className="batch2-note">
                      <div className="eyebrow">
                        INTELLIGENT CONFIGURATION
                      </div>

                      <h3>Recommended starting settings</h3>

                      <p>
                        Based on your detected
                        {' '}{frequency === 'h' ? 'hourly' : 'daily'}
                        {' '}dataset frequency.
                      </p>

                      <dl className="detail-grid">
                        <dt>History observations</dt>
                        <dd>{availableRows}</dd>

                        <dt>Forecast horizon</dt>
                        <dd>{suggestedHorizon}</dd>

                        <dt>Seasonal period</dt>
                        <dd>{suggestedPeriod}</dd>
                      </dl>

                      <p>
                        These are starting assumptions,
                        not measured seasonal patterns.
                        Use Backtesting Lab to evaluate them.
                      </p>

                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          workspace.setHistoryLimit(availableRows)
                          setHorizon(suggestedHorizon)
                          setSeasonalPeriod(suggestedPeriod)
                        }}
                      >
                        Apply recommended settings
                      </button>
                    </div>
                  )}

                <div className="form-grid">
                  <NumericField
                    label="Forecast horizon"
                    value={horizon}
                    min={1}
                    max={1000}
                    onChange={setHorizon}
                  />

                  <NumericField
                    label="Seasonal period"
                    value={seasonalPeriod}
                    min={2}
                    onChange={setSeasonalPeriod}
                  />

                  <NumericField
                    label="Confidence level"
                    value={confidence}
                    min={0.01}
                    max={0.99}
                    step={0.01}
                    onChange={setConfidence}
                  />

                  {selection.parameters.model === 'moving_average' && (
                    <NumericField
                      label="Moving average window"
                      value={movingWindow}
                      min={1}
                      onChange={setMovingWindow}
                    />
                  )}
                </div>
              </div>

              <div className="form-section">
                <h3>04 / Evaluation and persistence</h3>

                <label className="field">
                  <span>Experiment mode</span>
                  <select
                    value={evaluate ? 'holdout' : 'future'}
                    onChange={(event) => {
                      const holdout = event.target.value === 'holdout'
                      setEvaluate(holdout)
                      if (!holdout) setRegisterModel(false)
                    }}
                  >
                    <option value="holdout">
                      Historical holdout evaluation
                    </option>
                    <option value="future">
                      Future forecasting
                    </option>
                  </select>
                </label>

                {evaluate && (
                  <>
                    <label className="field">
                      <span>Experiment name</span>
                      <input
                        type="text"
                        required
                        maxLength={150}
                        value={name}
                        onChange={(event) =>
                          setName(event.target.value)
                        }
                      />
                    </label>

                    <label className="checkbox-field">
                      <input
                        type="checkbox"
                        checked={registerModel}
                        onChange={(event) =>
                          setRegisterModel(event.target.checked)
                        }
                      />
                      Register trained model
                    </label>
                  </>
                )}

                <p className="resource-detail">
                  {evaluate
                    ? 'Reserve the final horizon for evaluation against actual observations.'
                    : 'Train using the selected history and predict beyond its final timestamp.'}
                </p>
              </div>
            </fieldset>

            {error && (
              <div className="error-banner" role="alert">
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
                ? 'Processing forecast…'
                : 'Execute forecasting experiment'}
            </button>
          </form>
        </article>

        <section
          className="forecast-output"
          ref={outputRef}
          aria-label="Analysis results"
        >
          {job.data && <JobProgress job={job.data} />}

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
              <ForecastResults
                 result={job.data.result}
                 reportContext={reportContext}
               />
            )}

          {!jobId && (
            <article className="panel explorer-empty">
              <ChartLine size={48} />
              <h2>Forecast intelligence awaits</h2>
              <p>
                Select your dataset, configure a forecasting
                algorithm and execute an experiment to
                visualize real predictions.
              </p>
            </article>
          )}
        </section>
      </div>
    </div>
  )
}
