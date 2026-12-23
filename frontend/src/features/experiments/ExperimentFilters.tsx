import {
  RotateCcw,
  Search,
} from 'lucide-react'

import type {
  ExperimentRecord,
} from '../../types/experiments'

import {
  EXPERIMENT_STATUSES,
} from '../../utils/experiments'

import type {
  ExperimentSort,
} from '../../utils/experiments'

import {
  modelLabel,
} from '../../utils/models'

export interface ExperimentFilterState {
  search: string
  status: string
  model: string
  dataset: string
  sort: ExperimentSort
}

export function ExperimentFilters({
  records,
  filters,
  onChange,
}: {
  records: ExperimentRecord[]
  filters: ExperimentFilterState
  onChange: (filters: ExperimentFilterState) => void
}) {
  const models = [
    ...new Set(
      records.map((record) => record.model_name),
    ),
  ].sort()

  const datasets = [
    ...new Set(
      records.map((record) => record.dataset_name),
    ),
  ].sort()

  return (
    <div className="experiment-filter-toolbar">
      <label className="field">
        <span>Search experiments</span>

        <div className="experiment-search">
          <Search size={16} />

          <input
            value={filters.search}
            placeholder="Name, model, dataset, ID..."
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
          <span>Execution status</span>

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

            {EXPERIMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() +
                  status.slice(1)}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Forecasting model</span>

          <select
            value={filters.model}
            onChange={(event) =>
              onChange({
                ...filters,
                model: event.target.value,
              })
            }
          >
            <option value="all">All models</option>

            {models.map((model) => (
              <option key={model} value={model}>
                {modelLabel(model)}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Dataset</span>

          <select
            value={filters.dataset}
            onChange={(event) =>
              onChange({
                ...filters,
                dataset: event.target.value,
              })
            }
          >
            <option value="all">All datasets</option>

            {datasets.map((dataset) => (
              <option key={dataset} value={dataset}>
                {dataset}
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
                sort: event.target.value as ExperimentSort,
              })
            }
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Experiment name</option>
            <option value="rmse">Lowest RMSE</option>
            <option value="mae">Lowest MAE</option>
            <option value="duration">Shortest duration</option>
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
            model: 'all',
            dataset: 'all',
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
