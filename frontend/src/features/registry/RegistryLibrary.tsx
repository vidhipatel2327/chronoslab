import { useState } from 'react'

import {
  Database,
  Eye,
  Download,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

import type {
  RegisteredModel,
} from '../../types/registry'

import {
  exportRegistry,
  formatArtifactSize,
} from '../../utils/registry'

import {
  formatMetric,
  formatExperimentDate,
} from '../../utils/experiments'

import { modelLabel } from '../../utils/models'

export function RegistryLibrary({
  records,
  activeId,
  onInspect,
}: {
  records: RegisteredModel[]
  activeId: string | null
  onInspect: (id: string) => void
}) {
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)

  const pageCount = Math.max(
    1,
    Math.ceil(records.length / pageSize),
  )

  const currentPage = Math.min(
    page,
    pageCount - 1,
  )

  const start = currentPage * pageSize

  const visible = records.slice(
    start,
    start + pageSize,
  )

  return (
    <section className="experiment-panel">
      <div className="experiment-panel-heading">
        <div>
          <h2>Registered model library</h2>
          <p>Persistent forecasting model versions</p>
        </div>

        <Database size={21} />
      </div>

      <div className="experiment-library-actions">
        <span>
          {records.length} matching model versions
        </span>

        <button
          type="button"
          className="experiment-secondary-button"
          disabled={!records.length}
          onClick={() => exportRegistry(records)}
        >
          <Download size={15} />
          Export registry
        </button>
      </div>

      {!records.length ? (
        <div className="experiment-empty">
          <Database size={32} />

          <p>No matching registered models.</p>

          <small>
            Adjust the filters or register a trained
            model in Forecast Studio.
          </small>
        </div>
      ) : (
        <div className="experiment-table-scroll">
          <table className="experiment-table">
            <thead>
              <tr>
                <th>Model</th>
                <th>Version</th>
                <th>Status</th>
                <th>Artifact size</th>
                <th>Recorded RMSE</th>
                <th>Created</th>
                <th>Inspect</th>
              </tr>
            </thead>

            <tbody>
              {visible.map((record) => (
                <tr
                  key={record.id}
                  className={
                    activeId === record.id
                      ? 'experiment-active-row'
                      : ''
                  }
                >
                  <td>
                    <div className="experiment-record-name">
                      <strong>{record.name}</strong>

                      <small>
                        {modelLabel(record.model_type)}
                      </small>
                    </div>
                  </td>

                  <td>v{record.version}</td>

                  <td>
                    <span
                      className={`experiment-status ${
                        record.status === 'active'
                          ? 'experiment-status-completed'
                          : ''
                      }`}
                    >
                      {record.status}
                    </span>
                  </td>

                  <td>
                    {formatArtifactSize(
                      record.artifact_bytes,
                    )}
                  </td>

                  <td>
                    {formatMetric(record.metrics.rmse)}
                  </td>

                  <td>
                    {formatExperimentDate(
                      record.created_at,
                    )}
                  </td>

                  <td>
                    <button
                      type="button"
                      className="experiment-icon-button"
                      title="Inspect registered model"
                      aria-label={`Inspect ${record.name} version ${record.version}`}
                      onClick={() =>
                        onInspect(record.id)
                      }
                    >
                      <Eye size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="experiment-pagination">
        <span>
          {records.length
            ? `${start + 1}–${Math.min(
                start + pageSize,
                records.length,
              )} of ${records.length} versions`
            : '0 versions'}
        </span>

        <div className="experiment-pagination-controls">
          <select
            aria-label="Models per page"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value))
              setPage(0)
            }}
          >
            <option value={5}>5 rows</option>
            <option value={10}>10 rows</option>
            <option value={25}>25 rows</option>
            <option value={50}>50 rows</option>
          </select>

          <button
            type="button"
            className="experiment-icon-button"
            aria-label="Previous page"
            disabled={currentPage === 0}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={17} />
          </button>

          <span>{currentPage + 1} / {pageCount}</span>

          <button
            type="button"
            className="experiment-icon-button"
            aria-label="Next page"
            disabled={currentPage >= pageCount - 1}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </section>
  )
}
