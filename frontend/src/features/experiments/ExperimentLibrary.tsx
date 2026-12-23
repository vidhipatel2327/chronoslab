import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FlaskConical,
} from 'lucide-react'

import type {
  ExperimentRecord,
} from '../../types/experiments'

import {
  exportExperimentHistory,
  formatDuration,
  formatExperimentDate,
  formatMetric,
} from '../../utils/experiments'

import { modelLabel } from '../../utils/models'
import { ExperimentStatus } from './ExperimentStatus'

interface ExperimentLibraryProps {
  records: ExperimentRecord[]
  selectedIds: string[]
  activeId: string | null
  onSelectionChange: (ids: string[]) => void
  onInspect: (id: string) => void
}

export function ExperimentLibrary({
  records,
  selectedIds,
  activeId,
  onSelectionChange,
  onInspect,
}: ExperimentLibraryProps) {
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)

  const pageCount = Math.max(
    1,
    Math.ceil(records.length / pageSize),
  )

  const currentPage = Math.min(page, pageCount - 1)
  const start = currentPage * pageSize
  const visible = records.slice(start, start + pageSize)

  const selectable = visible.filter(
    (record) => record.status === 'completed',
  )

  const allSelected =
    selectable.length > 0 &&
    selectable.every(
      (record) => selectedIds.includes(record.id),
    )

  function toggle(id: string) {
    if (selectedIds.includes(id)) {
      onSelectionChange(
        selectedIds.filter((value) => value !== id),
      )
    } else if (selectedIds.length < 100) {
      onSelectionChange([...selectedIds, id])
    }
  }

  function togglePage() {
    const ids = selectable.map((record) => record.id)

    if (allSelected) {
      onSelectionChange(
        selectedIds.filter((id) => !ids.includes(id)),
      )
    } else {
      onSelectionChange(
        [...new Set([...selectedIds, ...ids])].slice(0, 100),
      )
    }
  }

  return (
    <section className="experiment-panel">
      <div className="experiment-panel-heading">
        <div>
          <h2>Experiment library</h2>
          <p>Persistent forecasting experiments</p>
        </div>
        <FlaskConical size={21} />
      </div>

      <div className="experiment-library-actions">
        <span>
          {selectedIds.length} selected for comparison
        </span>

        <button
          type="button"
          className="experiment-secondary-button"
          disabled={!selectedIds.length}
          onClick={() => onSelectionChange([])}
        >
          Clear selection
        </button>

        <button
          type="button"
          className="experiment-secondary-button"
          disabled={!records.length}
          onClick={() => exportExperimentHistory(records)}
        >
          <Download size={15} />
          Export history
        </button>
      </div>

      {records.length === 0 ? (
        <div className="experiment-empty">
          <FlaskConical size={32} />
          <p>No matching experiments.</p>
          <small>
            Adjust the filters or execute a forecasting
            experiment.
          </small>
        </div>
      ) : (
        <div className="experiment-table-scroll">
          <table className="experiment-table">
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="Select completed experiments on this page"
                    checked={allSelected}
                    disabled={!selectable.length}
                    onChange={togglePage}
                  />
                </th>
                <th>Experiment</th>
                <th>Status</th>
                <th>RMSE</th>
                <th>MAE</th>
                <th>Duration</th>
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
                    <input
                      type="checkbox"
                      aria-label={`Select ${record.name}`}
                      checked={selectedIds.includes(record.id)}
                      disabled={
                        record.status !== 'completed' ||
                        (
                          selectedIds.length >= 100 &&
                          !selectedIds.includes(record.id)
                        )
                      }
                      onChange={() => toggle(record.id)}
                    />
                  </td>

                  <td>
                    <div className="experiment-record-name">
                      <strong>{record.name}</strong>
                      <small>{modelLabel(record.model_name)}</small>
                      <small>{record.dataset_name}</small>
                    </div>
                  </td>

                  <td>
                    <ExperimentStatus status={record.status} />
                  </td>

                  <td>{formatMetric(record.metrics.rmse)}</td>
                  <td>{formatMetric(record.metrics.mae)}</td>
                  <td>{formatDuration(record.duration_seconds)}</td>
                  <td>{formatExperimentDate(record.created_at)}</td>

                  <td>
                    <button
                      type="button"
                      className="experiment-icon-button"
                      title="Inspect experiment"
                      aria-label={`Inspect ${record.name}`}
                      onClick={() => onInspect(record.id)}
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
              )} of ${records.length} experiments`
            : '0 experiments'}
        </span>

        <div className="experiment-pagination-controls">
          <select
            aria-label="Experiments per page"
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
