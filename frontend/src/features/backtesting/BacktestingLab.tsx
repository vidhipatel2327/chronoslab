import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useResultScroll } from '../../hooks/useResultScroll'
import type { FormEvent } from 'react'

import {
  ChartNoAxesCombined,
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

import {
  NumericField,
} from '../../components/ui/ModelConfiguration'

import {
  JobProgress,
} from '../../components/feedback/JobProgress'

import {
  defaultBacktestConfig,
  defaultBacktestModels,
  estimateFolds,
} from '../../utils/backtesting'

import {
  backtestingApi,
} from '../../api/backtesting'

import {
  getErrorMessage,
} from '../../api/client'

import {
  ValidationTimeline,
} from './ValidationTimeline'

import {
  BacktestModels,
} from './BacktestModels'

import {
  BacktestResults,
} from './BacktestResults'

import type {
  BacktestConfig,
  BacktestRequest,
  BacktestResponse,
  BacktestMode,
} from '../../types/backtesting'

export function BacktestingLab() {
  const workspace = useWorkspace()
  const datasets = useDatasets()
  const profile = useDatasetProfile(workspace.datasetId)

  const [config, setConfig] = useState(
    defaultBacktestConfig,
  )

  const [models, setModels] = useState(
    defaultBacktestModels,
  )

  const [baseline, setBaseline] =
    useState<string | null>('seasonal-naive')

  const [historyLimit, setHistoryLimit] =
    useState(1440)

  const [jobId, setJobId] =
    useState<string | null>(null)

  const [submitting, setSubmitting] =
    useState(false)

  const [error, setError] = useState('')

  const job = useJob<BacktestResponse>(jobId)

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

  const observations = Math.min(
    historyLimit,
    selectedDataset?.rows ?? 0,
  )

  const estimatedFolds = estimateFolds(
    observations,
    config,
  )

  const availableRows = selectedDataset?.rows ?? 0
  const recommendedHistory = Math.min(availableRows, 1440)

  const normalizedFrequency = frequency.trim().toLowerCase()

  const suggestedSeasonality =
    normalizedFrequency === 'h' || normalizedFrequency === '1h'
      ? 24
      : normalizedFrequency === 'd' || normalizedFrequency === '1d'
        ? 7
        : /^(w|1w)(-|$)/.test(normalizedFrequency)
          ? 52
          : ['ms', 'me', 'm'].includes(normalizedFrequency)
            ? 12
            : 1

  const recommendedTraining = Math.max(
    30,
    Math.floor(recommendedHistory * 0.66),
  )

  const recommendedHorizon = Math.max(
    1,
    Math.min(
      suggestedSeasonality * 2,
      Math.floor(
        (recommendedHistory - recommendedTraining) / 5,
      ),
      168,
    ),
  )

  const recommendedSeasonality = Math.max(
    1,
    Math.min(
      suggestedSeasonality,
      Math.floor(recommendedTraining / 2),
    ),
  )

  const canRecommend = recommendedHistory >= 31

  function applyRecommendedSettings() {
    if (!canRecommend) return

    setHistoryLimit(recommendedHistory)

    setConfig((previous) => ({
      ...previous,
      initial_train_size: recommendedTraining,
      horizon: recommendedHorizon,
      step_size: recommendedHorizon,
      max_folds: Math.min(
        5,
        Math.floor(
          (recommendedHistory - recommendedTraining)
          / recommendedHorizon,
        ),
      ),
      seasonal_period: recommendedSeasonality,
      gap: 0,
    }))

    setError('')
  }

  const requiredObservations =
    config.initial_train_size +
    config.horizon +
    config.gap

  function update<K extends keyof BacktestConfig>(
    key: K,
    value: BacktestConfig[K],
  ) {
    setConfig((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (active) return

    setError('')

    if (
      !workspace.datasetId ||
      !timestamp ||
      !target ||
      timestamp === target
    ) {
      setError(
        'Select a valid dataset, timestamp and target.',
      )
      return
    }

    if (
      !Number.isInteger(historyLimit) ||
      historyLimit < 30 ||
      historyLimit > 50000
    ) {
      setError(
        'History observations must be between 30 and 50,000.',
      )
      return
    }

    const numericValues = [
      config.initial_train_size,
      config.horizon,
      config.step_size,
      config.max_folds,
      config.seasonal_period,
      config.gap,
    ]

    if (
      numericValues.some(
        (value) => !Number.isInteger(value),
      ) ||
      config.initial_train_size < 30 ||
      config.horizon < 1 ||
      config.step_size < 1 ||
      config.max_folds < 1 ||
      config.max_folds > 100 ||
      config.seasonal_period < 1 ||
      config.gap < 0
    ) {
      setError('Invalid validation configuration.')
      return
    }

    if (config.horizon + config.gap > 1000) {
      setError(
        'Forecast horizon and gap cannot exceed 1,000 combined.',
      )
      return
    }

    if (estimatedFolds < 1) {
      setError(
        `No valid validation window is available. ${
          observations
        } observations are available. Review the training size, horizon and gap, or apply recommended settings.`,
      )
      return
    }

    if (models.length < 1 || models.length > 19) {
      setError('Configure between 1 and 19 models.')
      return
    }

    const names = models.map(
      (item) => item.name.trim(),
    )

    if (names.some((name) => !name)) {
      setError('Every comparison model requires a name.')
      return
    }

    if (
      new Set(
        names.map((name) => name.toLowerCase()),
      ).size !== names.length
    ) {
      setError('Comparison model names must be unique.')
      return
    }

    const baselineModel = models.find(
      (item) => item.id === baseline,
    )

    const payload: BacktestRequest = {
      dataset_id: workspace.datasetId,
      timestamp_column: timestamp,
      target_column: target,
      frequency: frequency || null,
      history_limit: historyLimit,

      models: Object.fromEntries(
        models.map((item) => [
          item.name.trim(),
          item.selection,
        ]),
      ),

      baseline: baselineModel?.name.trim() ?? null,
      backtest: config,
    }

    setSubmitting(true)

    try {
      const submitted = await backtestingApi.submit(
        payload,
      )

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
            INTELLIGENCE / MODEL VALIDATION
          </div>

          <h1>Backtesting Lab</h1>

          <p>
            Evaluate forecasting accuracy across
            chronological historical windows.
          </p>
        </div>
      </div>

      <div className="forecast-layout">
        <article className="panel forecast-configuration">
          <div className="panel-heading">
            <div>
              <h2>Experiment configuration</h2>
              <p>Chronological model evaluation</p>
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

                    {datasets.data?.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                      >
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>

                {datasets.isError && (
                  <div className="error-banner">
                    {getErrorMessage(datasets.error)}
                  </div>
                )}

                {profile.isError && (
                  <div className="error-banner">
                    {getErrorMessage(profile.error)}
                  </div>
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
                          <option
                            key={column}
                            value={column}
                          >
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
                          <option
                            key={column}
                            value={column}
                          >
                            {column}
                          </option>
                        ),
                      )}
                    </select>
                  </label>

                  <label className="field">
                    <span>Frequency</span>

                    <input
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
              </div>

              <div className="form-section">
                <h3>02 / Validation strategy</h3>

                {selectedDataset && (
                  <div className="batch2-note">
                    <div className="eyebrow">
                      INTELLIGENT CONFIGURATION
                    </div>

                    <strong>Recommended starting settings</strong>

                    <p>
                      Your dataset contains{' '}
                      {availableRows.toLocaleString()} observations.
                      The current analysis requests{' '}
                      {historyLimit.toLocaleString()} observations.
                    </p>

                    {canRecommend ? (
                      <>
                        <dl className="detail-grid">
                          <dt>History observations</dt>
                          <dd>{recommendedHistory}</dd>

                          <dt>Initial training size</dt>
                          <dd>{recommendedTraining}</dd>

                          <dt>Forecast horizon</dt>
                          <dd>{recommendedHorizon}</dd>

                          <dt>Seasonal period</dt>
                          <dd>{recommendedSeasonality}</dd>
                        </dl>

                        <p>
                          These are starting assumptions based on
                          dataset size and frequency, not measured
                          seasonal patterns or guaranteed optimal
                          model settings.
                        </p>

                        <button
                          type="button"
                          className="primary-button recommended-settings-button"
                          onClick={applyRecommendedSettings}
                        >
                          Apply recommended settings
                        </button>
                      </>
                    ) : (
                      <p>
                        At least 31 observations are needed for
                        a basic validation window. Individual
                        models may require additional history.
                      </p>
                    )}
                  </div>
                )}

                {selectedDataset &&
                  Number.isFinite(requiredObservations) &&
                  requiredObservations > observations && (
                    <div className="warning-banner" role="status">
                      This configuration requires at least{' '}
                      {requiredObservations.toLocaleString()}{' '}
                      observations, but only{' '}
                      {observations.toLocaleString()} are
                      estimated to be available. Reduce the
                      training size, horizon or evaluation gap,
                      increase available history, or apply the
                      recommended settings.
                    </div>
                  )}

                <label className="field">
                  <span>Window strategy</span>

                  <select
                    value={config.mode}
                    onChange={(event) =>
                      update(
                        'mode',
                        event.target.value as BacktestMode,
                      )
                    }
                  >
                    <option value="expanding">
                      Expanding window
                    </option>

                    <option value="sliding">
                      Sliding window
                    </option>
                  </select>
                </label>

                <p className="resource-detail">
                  {config.mode === 'expanding'
                    ? 'Training history grows with each fold.'
                    : 'Training history maintains a fixed size.'}
                </p>

                <div className="form-grid">
                  <NumericField
                    label="Initial training size"
                    value={config.initial_train_size}
                    min={30}
                    onChange={(value) =>
                      update('initial_train_size', value)
                    }
                  />

                  <NumericField
                    label="Forecast horizon"
                    value={config.horizon}
                    min={1}
                    max={1000}
                    onChange={(value) =>
                      update('horizon', value)
                    }
                  />

                  <NumericField
                    label="Step size"
                    value={config.step_size}
                    min={1}
                    onChange={(value) =>
                      update('step_size', value)
                    }
                  />

                  <NumericField
                    label="Maximum folds"
                    value={config.max_folds}
                    min={1}
                    max={100}
                    onChange={(value) =>
                      update('max_folds', value)
                    }
                  />

                  <NumericField
                    label="Seasonal period"
                    value={config.seasonal_period}
                    min={1}
                    onChange={(value) =>
                      update('seasonal_period', value)
                    }
                  />

                  <NumericField
                    label="Evaluation gap"
                    value={config.gap}
                    min={0}
                    max={999}
                    onChange={(value) =>
                      update('gap', value)
                    }
                  />
                </div>
              </div>

              <div className="form-section">
                <h3>03 / Forecasting engines</h3>

                <BacktestModels
                  models={models}
                  baseline={baseline}
                  onChange={setModels}
                  onBaselineChange={setBaseline}
                />
              </div>
            </fieldset>

            {estimatedFolds * models.length > 100 && (
              <div className="warning-banner">
                This experiment requires more than
                100 estimated training runs and may
                take considerable time.
              </div>
            )}

            {error && (
              <div className="error-banner" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="primary-button execute-button"
              disabled={
                active ||
                !workspace.datasetId ||
                !profile.data ||
                estimatedFolds < 1 ||
                config.horizon + config.gap > 1000
              }
            >
              {active
                ? <LoaderCircle className="spinner" size={18} />
                : <Play size={18} />}

              {active
                ? 'Evaluating forecasting models...'
                : 'Execute model comparison'}
            </button>
          </form>
        </article>

        <section
          className="forecast-output"
          ref={outputRef}
          aria-label="Analysis results"
        >
          <ValidationTimeline
            config={config}
            observations={observations}
            modelCount={models.length}
          />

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
              <>
                <article className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Completed validation configuration</h2>
                      <p>
                        Parameters used for these results
                      </p>
                    </div>
                  </div>

                  <dl className="detail-grid">
                    {Object.entries(
                      job.data.result.configuration,
                    ).map(([name, value]) => (
                      <div
                        className="backtest-detail-pair"
                        key={name}
                      >
                        <dt>
                          {name.replaceAll('_', ' ')}
                        </dt>

                        <dd>{String(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </article>

                <BacktestResults
                  key={job.data.id}
                  result={job.data.result}
                />
              </>
            )}

          {!jobId && (
            <article className="panel explorer-empty">
              <ChartNoAxesCombined size={48} />

              <h2>Model validation awaits</h2>

              <p>
                Configure chronological evaluation
                windows and forecasting algorithms
                to compare predictive performance.
              </p>
            </article>
          )}
        </section>
      </div>
    </div>
  )
}
