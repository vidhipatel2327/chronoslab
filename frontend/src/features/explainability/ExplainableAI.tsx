import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  BrainCircuit,
  Play,
  LoaderCircle,
  SlidersHorizontal,
} from 'lucide-react'

import {
  useDatasets,
  useDatasetProfile,
} from '../../hooks/useDatasets'

import {
  useWorkspace,
} from '../../stores/workspace'

import { useJob } from '../../hooks/useJob'

import {
  ModelConfiguration,
  NumericField,
} from '../../components/ui/ModelConfiguration'

import {
  JobProgress,
} from '../../components/feedback/JobProgress'

import {
  explainabilityApi,
} from '../../api/explainability'

import {
  getErrorMessage,
} from '../../api/client'

import {
  defaultExplanationConfig,
} from '../../utils/explainability'

import {
  defaultExplainableModel,
} from '../../utils/explainableModel'

import {
  ExplainabilityResults,
} from './ExplainabilityResults'

import type {
  ExplanationConfig,
  ExplainabilityRequest,
  ExplainabilityResponse,
} from '../../types/explainability'

export function ExplainableAI() {
  const workspace = useWorkspace()
  const datasets = useDatasets()
  const profile = useDatasetProfile(workspace.datasetId)

  const [model, setModel] = useState(
    defaultExplainableModel,
  )

  const [config, setConfig] = useState(
    defaultExplanationConfig,
  )

  const [historyLimit, setHistoryLimit] =
    useState(1440)

  const [includePermutation, setIncludePermutation] =
    useState(true)

  const [permutationObservations, setPermutationObservations] =
    useState(100)

  const [jobId, setJobId] =
    useState<string | null>(null)

  const [submitting, setSubmitting] =
    useState(false)

  const [error, setError] = useState('')

  const job = useJob<ExplainabilityResponse>(jobId)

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

  function update<K extends keyof ExplanationConfig>(
    key: K,
    value: ExplanationConfig[K],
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

    if (model.family !== 'machine_learning') {
      setError(
        'Explainability requires a classical machine learning model.',
      )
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

    if (
      config.sample_size > available ||
      config.background_size > available ||
      (
        includePermutation &&
        permutationObservations > available
      )
    ) {
      setError(
        'Explanation sample sizes cannot exceed available observations.',
      )
      return
    }

    const payload: ExplainabilityRequest = {
      dataset_id: workspace.datasetId,
      timestamp_column: timestamp,
      target_column: target,
      frequency: frequency || null,
      history_limit: historyLimit,
      model,
      explanation: config,
      include_permutation: includePermutation,
      permutation_observations: permutationObservations,
    }

    setSubmitting(true)

    try {
      const submitted = await explainabilityApi.submit(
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
            INTELLIGENCE / MODEL INTERPRETABILITY
          </div>

          <h1>Explainable AI</h1>

          <p>
            Understand forecasting behavior through
            SHAP explanations and feature importance.
          </p>
        </div>
      </div>

      <div className="forecast-layout">
        <article className="panel forecast-configuration">
          <div className="panel-heading">
            <div>
              <h2>Explanation configuration</h2>
              <p>Model interpretation parameters</p>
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
                <h3>02 / Explainable model</h3>

                <ModelConfiguration
                  selection={model}
                  onChange={setModel}
                  allowedFamilies={[
                    'machine_learning',
                  ]}
                />

                <p className="resource-detail">
                  Seven classical machine learning
                  algorithms are available for
                  model interpretation.
                </p>
              </div>

              <div className="form-section">
                <h3>03 / SHAP configuration</h3>

                <div className="form-grid">
                  <NumericField
                    label="Background observations"
                    value={config.background_size}
                    min={2}
                    max={200}
                    onChange={(value) =>
                      update('background_size', value)
                    }
                  />

                  <NumericField
                    label="Explained observations"
                    value={config.sample_size}
                    min={1}
                    max={200}
                    onChange={(value) =>
                      update('sample_size', value)
                    }
                  />

                  <NumericField
                    label="Random seed"
                    value={config.random_seed}
                    min={0}
                    max={4294967295}
                    onChange={(value) =>
                      update('random_seed', value)
                    }
                  />
                </div>

                <p className="resource-detail">
                  Larger sample sizes provide more
                  explanations but increase
                  computational requirements.
                </p>
              </div>

              <div className="form-section">
                <h3>04 / Permutation importance</h3>

                <label className="checkbox-field">
                  <input
                    type="checkbox"
                    checked={includePermutation}
                    onChange={(event) =>
                      setIncludePermutation(
                        event.target.checked,
                      )
                    }
                  />

                  Calculate permutation importance
                </label>

                {includePermutation && (
                  <div className="form-grid">
                    <NumericField
                      label="Permutation observations"
                      value={permutationObservations}
                      min={2}
                      max={1000}
                      onChange={
                        setPermutationObservations
                      }
                    />

                    <NumericField
                      label="Permutation repetitions"
                      value={config.permutation_repeats}
                      min={1}
                      max={50}
                      onChange={(value) =>
                        update(
                          'permutation_repeats',
                          value,
                        )
                      }
                    />
                  </div>
                )}
              </div>

              <div className="analysis-notice">
                Historical in-sample explanations
                describe model behavior, not causal
                relationships or independent validation.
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
                ? 'Calculating explanations...'
                : 'Execute model explanation'}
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
                className="secondary-button"
                onClick={() => void job.refetch()}
              >
                Retry status
              </button>
            </div>
          )}

          {job.data?.status === 'completed' &&
            job.data.result && (
              <ExplainabilityResults
                key={job.data.id}
                result={job.data.result}
              />
            )}

          {!jobId && (
            <article className="panel explorer-empty">
              <BrainCircuit size={48} />

              <h2>Model intelligence awaits</h2>

              <p>
                Configure a forecasting model to
                investigate global feature importance
                and individual prediction contributions.
              </p>
            </article>
          )}
        </section>
      </div>
    </div>
  )
}
