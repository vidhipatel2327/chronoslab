import { useState } from 'react'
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

import {
  ModelConfiguration,
  NumericField,
} from '../../components/ui/ModelConfiguration'

import {
  JobProgress,
} from '../../components/feedback/JobProgress'

import { scenariosApi } from '../../api/scenarios'
import { getErrorMessage } from '../../api/client'

import {
  defaultExplainableModel,
} from '../../utils/explainableModel'

import {
  defaultScenarios,
  validateScenarios,
  parseSensitivityLevels,
} from '../../utils/scenarios'

import { ScenarioEditor } from './ScenarioEditor'
import { ScenarioResults } from './ScenarioResults'
import { SensitivityResults } from './SensitivityResults'

import type {
  ScenarioResponse,
  SensitivityResponse,
} from '../../types/scenarios'

type AnalysisMode = 'scenarios' | 'sensitivity'

export function ScenarioSimulator() {
  const workspace = useWorkspace()
  const datasets = useDatasets()

  const profile = useDatasetProfile(
    workspace.datasetId,
  )

  const [mode, setMode] =
    useState<AnalysisMode>('scenarios')

  const [submittedMode, setSubmittedMode] =
    useState<AnalysisMode>('scenarios')

  const [model, setModel] = useState(
    defaultExplainableModel,
  )

  const [scenarios, setScenarios] = useState(
    defaultScenarios,
  )

  const [historyLimit, setHistoryLimit] =
    useState(1440)

  const [horizon, setHorizon] = useState(24)

  const [affectedObservations, setAffectedObservations] =
    useState(24)

  const [levels, setLevels] =
    useState('-20, -10, -5, 0, 5, 10, 20')

  const [jobId, setJobId] =
    useState<string | null>(null)

  const [submitting, setSubmitting] =
    useState(false)

  const [error, setError] = useState('')

  const job = useJob<
    ScenarioResponse | SensitivityResponse
  >(jobId)

  const active = submitting || Boolean(
    jobId &&
    !job.isError &&
    (
      !job.data ||
      ['pending', 'running'].includes(
        job.data.status,
      )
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

    if (model.family !== 'machine_learning') {
      setError(
        'Scenario analysis requires a classical machine learning model.',
      )
      return
    }

    if (
      !Number.isInteger(historyLimit) ||
      historyLimit < 30 ||
      historyLimit > 50000 ||
      !Number.isInteger(horizon) ||
      horizon < 1 ||
      horizon > 168
    ) {
      setError('Invalid history or forecast horizon.')
      return
    }

    const available = Math.min(
      historyLimit,
      selectedDataset?.rows ?? 0,
    )

    if (available < 30) {
      setError(
        'At least 30 historical observations are required.',
      )
      return
    }

    const common = {
      dataset_id: workspace.datasetId,
      timestamp_column: timestamp,
      target_column: target,
      frequency: frequency || null,
      history_limit: historyLimit,
      model,
      horizon,
    }

    setSubmitting(true)

    try {
      if (mode === 'scenarios') {
        const validation = validateScenarios(
          scenarios,
          available,
        )

        if (validation) {
          throw new Error(validation)
        }

        const submitted =
          await scenariosApi.simulate({
            ...common,
            scenarios: scenarios.map((item) => ({
              ...item,
              name: item.name.trim(),
            })),
          })

        setSubmittedMode('scenarios')
        setJobId(submitted.id)
      } else {
        const magnitudes =
          parseSensitivityLevels(levels)

        if (
          !Number.isInteger(affectedObservations) ||
          affectedObservations < 1 ||
          affectedObservations > 10000 ||
          affectedObservations > available
        ) {
          throw new Error(
            'Invalid sensitivity observation window.',
          )
        }

        const submitted =
          await scenariosApi.sensitivity({
            ...common,
            magnitudes,
            affected_observations:
              affectedObservations,
          })

        setSubmittedMode('sensitivity')
        setJobId(submitted.id)
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : getErrorMessage(error),
      )
    } finally {
      setSubmitting(false)
    }
  }

  const result =
    job.data?.status === 'completed'
      ? job.data.result
      : null

  return (
    <div className="workspace">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            INTELLIGENCE / HYPOTHETICAL ANALYSIS
          </div>

          <h1>Scenario Simulator</h1>

          <p>
            Explore alternative historical conditions
            and investigate forecasting model responses.
          </p>
        </div>
      </div>

      <div className="forecast-layout">
        <article className="panel forecast-configuration">
          <div className="panel-heading">
            <div>
              <h2>Simulation configuration</h2>
              <p>Hypothetical analysis parameters</p>
            </div>

            <SlidersHorizontal size={20} />
          </div>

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
                    <option value="">
                      Select dataset
                    </option>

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
                      <option value="">
                        Select column
                      </option>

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
                      <option value="">
                        Select target
                      </option>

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
                <h3>02 / Forecasting engine</h3>

                <ModelConfiguration
                  selection={model}
                  onChange={setModel}
                  allowedFamilies={[
                    'machine_learning',
                  ]}
                />

                <NumericField
                  label="Forecast horizon"
                  value={horizon}
                  min={1}
                  max={168}
                  onChange={setHorizon}
                />
              </div>

              <div className="form-section">
                <h3>03 / Analytical mode</h3>

                <div className="scenario-mode-selector">
                  <button
                    type="button"
                    aria-pressed={mode === 'scenarios'}
                    className={`secondary-button ${
                      mode === 'scenarios'
                        ? 'active'
                        : ''
                    }`}
                    onClick={() => {
                      setMode('scenarios')
                      setError('')
                    }}
                  >
                    What-if
                  </button>

                  <button
                    type="button"
                    aria-pressed={mode === 'sensitivity'}
                    className={`secondary-button ${
                      mode === 'sensitivity'
                        ? 'active'
                        : ''
                    }`}
                    onClick={() => {
                      setMode('sensitivity')
                      setError('')
                    }}
                  >
                    Sensitivity
                  </button>
                </div>

                {mode === 'scenarios' ? (
                  <ScenarioEditor
                    scenarios={scenarios}
                    onChange={setScenarios}
                  />
                ) : (
                  <div>
                    <label className="field">
                      <span>
                        Historical percentage changes
                      </span>

                      <input
                        required
                        value={levels}
                        onChange={(event) =>
                          setLevels(event.target.value)
                        }
                        placeholder="-20, -10, 0, 10, 20"
                      />
                    </label>

                    <p className="resource-detail">
                      Enter up to 20 comma-separated
                      percentage changes.
                    </p>

                    <NumericField
                      label="Affected observations"
                      value={affectedObservations}
                      min={1}
                      max={10000}
                      onChange={setAffectedObservations}
                    />

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        setLevels(
                          '-20, -10, -5, 0, 5, 10, 20',
                        )
                      }
                    >
                      Restore default levels
                    </button>
                  </div>
                )}
              </div>

              <div className="analysis-notice">
                Simulations modify recent historical
                observations while keeping the trained
                model fixed. Results describe hypothetical
                model responses, not causal predictions.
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
              type="submit"
              className="primary-button execute-button"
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
                ? 'Executing analysis...'
                : mode === 'scenarios'
                  ? 'Execute scenario simulation'
                  : 'Execute sensitivity analysis'}
            </button>
          </form>
        </article>

        <section className="forecast-output">
          {job.data && (
            <JobProgress job={job.data} />
          )}

          {job.isError && (
            <div className="error-banner">
              {getErrorMessage(job.error)}

              <button
                type="button"
                className="secondary-button"
                onClick={() => void job.refetch()}
              >
                Retry status
              </button>
            </div>
          )}

          {result &&
            submittedMode === 'scenarios' &&
            'scenarios' in result && (
              <ScenarioResults
                key={jobId}
                result={result}
              />
            )}

          {result &&
            submittedMode === 'sensitivity' &&
            'sensitivity' in result && (
              <SensitivityResults
                key={jobId}
                result={result}
              />
            )}

          {!jobId && (
            <article className="panel explorer-empty">
              <Activity size={48} />

              <h2>Scenario intelligence awaits</h2>

              <p>
                Configure hypothetical historical
                modifications to explore alternative
                forecasting outcomes.
              </p>
            </article>
          )}
        </section>
      </div>
    </div>
  )
}
