import {
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  Database,
  RefreshCw,
  LoaderCircle,
} from 'lucide-react'

import {
  useRegisteredModels,
  useRegisteredModel,
} from '../../hooks/useRegistry'

import {
  filterRegistry,
} from '../../utils/registry'

import { getErrorMessage } from '../../api/client'

import { RegistrySummary } from './RegistrySummary'
import { RegistryFilters } from './RegistryFilters'
import { RegistryLibrary } from './RegistryLibrary'
import { RegistryInvestigation } from './RegistryInvestigation'

import type {
  RegistryFilters as Filters,
} from '../../types/registry'

export function ModelRegistry() {
  const registry = useRegisteredModels()

  const [filters, setFilters] =
    useState<Filters>({
      search: '',
      status: 'all',
      algorithm: 'all',
      sort: 'newest',
    })

  const [activeId, setActiveId] =
    useState<string | null>(null)

  const [inspectionRequest, setInspectionRequest] =
    useState(0)

  const investigationRef =
    useRef<HTMLDivElement>(null)

  const investigation =
    useRegisteredModel(activeId)

  const records = registry.data ?? []

  const filtered = filterRegistry(
    records,
    filters,
  )

  const investigationReady =
    Boolean(investigation.data)

  const investigationFailed =
    investigation.isError

  useEffect(() => {
    if (!activeId || inspectionRequest === 0) return

    if (
      !investigationReady &&
      !investigationFailed
    ) return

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

  function inspectModel(id: string) {
    setActiveId(id)

    setInspectionRequest(
      (previous) => previous + 1,
    )
  }

  return (
    <div className="workspace experiment-workspace registry-workspace">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            MLOPS / MODEL LIFECYCLE
          </div>

          <h1>Model Registry</h1>

          <p>
            Manage, investigate, verify and reuse
            persistent forecasting models.
          </p>
        </div>

        <button
          type="button"
          className="experiment-secondary-button"
          disabled={registry.isFetching}
          onClick={() => {
            void registry.refetch()

            if (activeId) {
              void investigation.refetch()
            }
          }}
        >
          <RefreshCw
            size={16}
            className={
              registry.isFetching ? 'spinner' : ''
            }
          />

          Refresh registry
        </button>
      </div>

      {registry.isPending && (
        <section className="experiment-panel experiment-empty">
          <LoaderCircle
            size={32}
            className="spinner"
          />

          <p>Loading registered models...</p>
        </section>
      )}

      {registry.isError && (
        <div
          className="experiment-error"
          role="alert"
        >
          {getErrorMessage(registry.error)}
        </div>
      )}

      {registry.data && (
        <>
          <RegistrySummary records={records} />

          <section className="experiment-panel">
            <div className="experiment-panel-heading">
              <div>
                <h2>Model discovery</h2>

                <p>
                  Search and organize registered
                  forecasting engines
                </p>
              </div>

              <Database size={21} />
            </div>

            <RegistryFilters
              records={records}
              filters={filters}
              onChange={setFilters}
            />

            <p className="experiment-information">
              Showing {filtered.length} of {records.length}
              {' '}registered model versions.
              The registry refreshes automatically
              every 15 seconds.
            </p>
          </section>

          <RegistryLibrary
            key={JSON.stringify(filters)}
            records={filtered}
            activeId={activeId}
            onInspect={inspectModel}
          />

          {!activeId && (
            <section className="experiment-panel experiment-empty">
              <Database size={36} />

              <h2>Model investigation awaits</h2>

              <p>
                Select the eye icon beside a registered
                model to inspect its metadata, verify
                artifact integrity and generate forecasts.
              </p>
            </section>
          )}

          <div
            ref={investigationRef}
            className="registry-investigation-anchor"
          >
            {activeId && investigation.isPending && (
              <section className="experiment-panel experiment-empty">
                <LoaderCircle
                  size={28}
                  className="spinner"
                />

                <p>Loading model investigation...</p>
              </section>
            )}

            {activeId && investigation.isError && (
              <div
                className="experiment-error"
                role="alert"
              >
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
              <RegistryInvestigation
                key={activeId}
                model={investigation.data}
                records={records}
                onInspect={inspectModel}
                onClose={() => setActiveId(null)}
              />
            )}
          </div>
        </>
      )}
    </div>
  )
}
