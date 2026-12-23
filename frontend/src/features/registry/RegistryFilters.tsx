import {
  Search,
  RotateCcw,
} from 'lucide-react'

import type {
  RegisteredModel,
  RegistryFilters as Filters,
  RegistrySort,
} from '../../types/registry'

import { modelLabel } from '../../utils/models'

export function RegistryFilters({
  records,
  filters,
  onChange,
}: {
  records: RegisteredModel[]
  filters: Filters
  onChange: (filters: Filters) => void
}) {
  const algorithms = [
    ...new Set(
      records.map((record) => record.model_type),
    ),
  ].sort()

  return (
    <div className="experiment-filter-toolbar">
      <label className="field">
        <span>Search registered models</span>

        <div className="experiment-search">
          <Search size={16} />

          <input
            value={filters.search}
            placeholder="Model, version, ID, fingerprint..."
            onChange={(event) =>
              onChange({
                ...filters,
                search: event.target.value,
              })
            }
          />
        </div>
      </label>

      <div className="experiment-filter-grid">
        <label className="field">
          <span>Model status</span>

          <select
            value={filters.status}
            onChange={(event) =>
              onChange({
                ...filters,
                status: event.target.value,
              })
            }
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </label>

        <label className="field">
          <span>Forecasting algorithm</span>

          <select
            value={filters.algorithm}
            onChange={(event) =>
              onChange({
                ...filters,
                algorithm: event.target.value,
              })
            }
          >
            <option value="all">All algorithms</option>

            {algorithms.map((algorithm) => (
              <option
                key={algorithm}
                value={algorithm}
              >
                {modelLabel(algorithm)}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Sort by</span>

          <select
            value={filters.sort}
            onChange={(event) =>
              onChange({
                ...filters,
                sort: event.target.value as RegistrySort,
              })
            }
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Model name</option>
            <option value="version">Highest version</option>
            <option value="size">Largest artifact</option>
            <option value="rmse">Lowest recorded RMSE</option>
          </select>
        </label>
      </div>

      <button
        type="button"
        className="experiment-secondary-button"
        onClick={() =>
          onChange({
            search: '',
            status: 'all',
            algorithm: 'all',
            sort: 'newest',
          })
        }
      >
        <RotateCcw size={15} />
        Reset filters
      </button>
    </div>
  )
}
