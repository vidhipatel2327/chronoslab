import { useEffect, useRef, useState } from 'react'

import {
  FlaskConical,
  RefreshCw,
  GitCompare,
  LoaderCircle,
  Info,
} from 'lucide-react'

import {
  useExperiments,
  useExperiment,
  useExperimentComparison,
} from '../../hooks/useExperiments'

import {
  EXPERIMENT_METRICS,
  filterExperiments,
  comparisonIssue,
} from '../../utils/experiments'

import { getErrorMessage } from '../../api/client'

import { ExperimentSummary } from './ExperimentSummary'
import { ExperimentFilters } from './ExperimentFilters'
import { ExperimentLibrary } from './ExperimentLibrary'
import { ExperimentInvestigation } from './ExperimentInvestigation'
import { ExperimentComparison } from './ExperimentComparison'

import type {
  ExperimentFilterState,
} from './ExperimentFilters'

import type {
  ExperimentMetric,
} from '../../types/experiments'

export function ExperimentHistory() {
  const history = useExperiments()

  const [filters, setFilters] =
    useState<ExperimentFilterState>({
      search: '',
      status: 'all',
      model: 'all',
      dataset: 'all',
      sort: 'newest',
    })

  const [selectedIds, setSelectedIds] =
    useState<string[]>([])

  const [activeId, setActiveId] =
    useState<string | null>(null)

  const [metric, setMetric] =
    useState<ExperimentMetric>('rmse')

  const investigationRef = useRef<HTMLDivElement>(null)

  const [inspectionRequest, setInspectionRequest] =
    useState(0)

  const investigation = useExperiment(activeId)

  const investigationReady = Boolean(investigation.data)
  const investigationFailed = investigation.isError

  useEffect(() => {
    if (!activeId || inspectionRequest === 0) return

    if (!investigationReady && !investigationFailed) return

    const frame = requestAnimationFrame(() => {
      investigationRef.current?.scrollIntoView({
        behavior: window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches ? 'instant' : 'smooth',
        block: 'start',
      })
    })

    return () => cancelAnimationFrame(frame)
  }, [
    activeId,
    inspectionRequest,
    investigationReady,
    investigationFailed,
  ])

  function inspectExperiment(id: string) {
    setActiveId(id)
    setInspectionRequest((previous) => previous + 1)
  }
  const comparison = useExperimentComparison()

  const records = history.data ?? []

  const filtered = filterExperiments(
    records,
    filters,
  )

  const selected = records.filter(
    (record) => selectedIds.includes(record.id),
  )

  const issue =
    selected.length !== selectedIds.length
      ? 'Some selected experiments are no longer available.'
      : comparisonIssue(selected, metric)

  function updateSelection(ids: string[]) {
    setSelectedIds(ids)
    comparison.reset()
  }

  function executeComparison() {
    if (issue || comparison.isPending) return

    comparison.mutate({
      experiment_ids: selectedIds,
      metric,
    })
  }

  return (
    <div className="workspace experiment-workspace">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            MLOPS / EXPERIMENT INTELLIGENCE
          </div>

          <h1>Experiment History</h1>

          <p>
            Track, investigate and compare persistent
            forecasting experiments.
          </p>
        </div>

        <button
          type="button"
          className="experiment-secondary-button"
          disabled={history.isFetching}
          onClick={() => void history.refetch()}
        >
          <RefreshCw
            size={16}
            className={
              history.isFetching ? 'spinner' : ''
            }
          />
          Refresh history
        </button>
      </div>

      {history.isPending && (
        <section className="experiment-panel experiment-empty">
          <LoaderCircle
            size={32}
            className="spinner"
          />
          <p>Loading persistent experiments...</p>
        </section>
      )}

      {history.isError && (
        <div className="experiment-error" role="alert">
          {getErrorMessage(history.error)}
        </div>
      )}

      {history.data && (
        <>
          <ExperimentSummary records={records} />

          <section className="experiment-panel">
            <div className="experiment-panel-heading">
              <div>
                <h2>Experiment discovery</h2>
                <p>
                  Search and organize historical runs
                </p>
              </div>

              <FlaskConical size={20} />
            </div>

            <ExperimentFilters
              records={records}
              filters={filters}
              onChange={setFilters}
            />

            <p className="experiment-information">
              Showing {filtered.length} of {records.length}
              {' '}retrieved experiments.
              History refreshes automatically every
              15 seconds.
            </p>

            {records.length >= 1000 && (
              <p className="experiment-information">
                The current retrieval limit is 1,000
                records. Additional records may exist.
              </p>
            )}
          </section>

          <ExperimentLibrary
            key={JSON.stringify(filters)}
            records={filtered}
            selectedIds={selectedIds}
            activeId={activeId}
            onSelectionChange={updateSelection}
            onInspect={inspectExperiment}
          />

          <section className="experiment-panel">
            <div className="experiment-panel-heading">
              <div>
                <h2>Compare experiments</h2>
                <p>
                  Evaluate compatible historical runs
                </p>
              </div>

              <GitCompare size={21} />
            </div>

            <div className="experiment-comparison-controls">
              <label className="field">
                <span>Evaluation metric</span>

                <select
                  value={metric}
                  disabled={comparison.isPending}
                  onChange={(event) => {
                    setMetric(
                      event.target.value as ExperimentMetric,
                    )
                    comparison.reset()
                  }}
                >
                  {EXPERIMENT_METRICS.map((item) => (
                    <option key={item} value={item}>
                      {item.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="primary-button"
                disabled={
                  Boolean(issue) ||
                  comparison.isPending
                }
                onClick={executeComparison}
              >
                {comparison.isPending
                  ? <LoaderCircle size={16} className="spinner" />
                  : <GitCompare size={16} />}

                {comparison.isPending
                  ? 'Comparing...'
                  : `Compare ${selected.length} experiments`}
              </button>
            </div>

            {selected.length > 0 && (
              <div className="experiment-selected-list">
                {selected.map((record) => (
                  <div
                    className="experiment-selected-item"
                    key={record.id}
                  >
                    <span>{record.name}</span>

                    <button
                      type="button"
                      disabled={comparison.isPending}
                      className="experiment-secondary-button"
                      onClick={() =>
                        updateSelection(
                          selectedIds.filter(
                            (id) => id !== record.id,
                          ),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            {issue && (
              <div className="experiment-notice">
                <Info size={17} />
                <span>{issue}</span>
              </div>
            )}

            <p className="experiment-information">
              Comparisons require completed experiments
              with matching dataset fingerprints,
              forecast horizons and seasonal periods.
              Selections are retained across filters
              and pages.
            </p>

            {comparison.isError && (
              <div className="experiment-error" role="alert">
                {getErrorMessage(comparison.error)}
              </div>
            )}
          </section>

          {comparison.data && !issue && (
            <ExperimentComparison
              result={comparison.data}
            />
          )}

          <div
            ref={investigationRef}
            style={{ scrollMarginTop: '24px' }}
          >
          {activeId && investigation.isPending && (
            <section className="experiment-panel experiment-empty">
              <LoaderCircle
                size={28}
                className="spinner"
              />
              <p>Loading experiment details...</p>
            </section>
          )}

          {activeId && investigation.isError && (
            <div className="experiment-error">
              {getErrorMessage(investigation.error)}

              <button
                type="button"
                className="experiment-secondary-button"
                onClick={() =>
                  void investigation.refetch()
                }
              >
                Retry investigation
              </button>
            </div>
          )}

          {activeId && investigation.data && (
            <ExperimentInvestigation
              record={investigation.data}
              onClose={() => setActiveId(null)}
            />
          )}
          </div>
        </>
      )}
    </div>
  )
}
