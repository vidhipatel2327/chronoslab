import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Table2,
} from 'lucide-react'

import { useDatasetPreview } from '../../hooks/useDatasets'
import { getErrorMessage } from '../../api/client'

function formatCell(value: unknown): string {
  if (value === null || value === undefined) {
    return 'Missing'
  }

  if (typeof value === 'number') {
    return value.toLocaleString(undefined, {
      maximumFractionDigits: 4,
    })
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

export function DataPreview({
  datasetId,
}: {
  datasetId: string
}) {
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)

  const preview = useDatasetPreview(
    datasetId,
    pageSize,
    page * pageSize,
  )

  const total = preview.data?.total_rows ?? 0
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <h2>Dataset preview</h2>
          <p>Inspect original observations</p>
        </div>
        <Table2 size={20} />
      </div>

      {preview.isPending && (
        <p className="empty-state">Loading observations…</p>
      )}

      {preview.isError && (
        <div className="error-banner">
          {getErrorMessage(preview.error)}
        </div>
      )}

      {preview.data && (
        <>
          <div className="table-scroll preview-scroll">
            <table className="data-table preview-table">
              <thead>
                <tr>
                  <th>#</th>
                  {preview.data.columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {preview.data.rows.map((row, index) => (
                  <tr key={page * pageSize + index}>
                    <td className="mono row-number">
                      {page * pageSize + index + 1}
                    </td>

                    {preview.data.columns.map((column) => (
                      <td
                        key={column}
                        className={
                          row[column] == null
                            ? 'missing-cell'
                            : 'mono'
                        }
                      >
                        {formatCell(row[column])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <span>
              {total
                ? `${page * pageSize + 1}–${Math.min(
                    (page + 1) * pageSize,
                    total,
                  )}`
                : '0'}
              {' '}of {total.toLocaleString()} observations
            </span>

            <div className="pagination-actions">
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value))
                  setPage(0)
                }}
              >
                {[10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size} rows
                  </option>
                ))}
              </select>

              <button
                className="icon-button"
                aria-label="Previous page"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={17} />
              </button>

              <span>{page + 1} / {pageCount}</span>

              <button
                className="icon-button"
                aria-label="Next page"
                disabled={page + 1 >= pageCount}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </>
      )}
    </article>
  )
}
