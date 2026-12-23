import { Plus, Trash2, Layers } from 'lucide-react'

import {
  ModelConfiguration,
} from '../../components/ui/ModelConfiguration'

import type {
  BacktestModelEntry,
} from '../../types/backtesting'

export function BacktestModels({
  models,
  baseline,
  onChange,
  onBaselineChange,
}: {
  models: BacktestModelEntry[]
  baseline: string | null
  onChange: (models: BacktestModelEntry[]) => void
  onBaselineChange: (baseline: string | null) => void
}) {
  function update(
    id: string,
    changes: Partial<BacktestModelEntry>,
  ) {
    onChange(
      models.map((item) =>
        item.id === id
          ? { ...item, ...changes }
          : item,
      ),
    )
  }

  function addModel() {
    if (models.length >= 19) return

    onChange([
      ...models,
      {
        id: crypto.randomUUID(),
        name: `Model ${models.length + 1}`,
        selection: {
          family: 'statistical',
          parameters: {
            model: 'seasonal_naive',
          },
        },
      },
    ])
  }

  function removeModel(id: string) {
    if (models.length <= 1) return

    onChange(
      models.filter((item) => item.id !== id),
    )

    if (baseline === id) {
      onBaselineChange(null)
    }
  }

  return (
    <div className="backtest-models">
      <div className="panel-heading">
        <div>
          <h2>Model comparison</h2>
          <p>{models.length} / 19 configured models</p>
        </div>

        <Layers size={20} />
      </div>

      {models.map((item, index) => (
        <article
          className="backtest-model-card"
          key={item.id}
        >
          <div className="panel-heading">
            <h3>Model {index + 1}</h3>

            <button
              type="button"
              className="secondary-button"
              disabled={models.length <= 1}
              aria-label={`Remove ${item.name}`}
              onClick={() => removeModel(item.id)}
            >
              <Trash2 size={15} />
            </button>
          </div>

          <label className="field">
            <span>Comparison name</span>

            <input
              required
              maxLength={80}
              value={item.name}
              onChange={(event) =>
                update(item.id, {
                  name: event.target.value,
                })
              }
            />
          </label>

          <details
            className="advanced-settings"
            open={index === 0}
          >
            <summary>Algorithm configuration</summary>

            <ModelConfiguration
              selection={item.selection}
              onChange={(selection) =>
                update(item.id, { selection })
              }
            />
          </details>
        </article>
      ))}

      <button
        type="button"
        className="secondary-button"
        disabled={models.length >= 19}
        onClick={addModel}
      >
        <Plus size={16} />
        Add comparison model
      </button>

      <label className="field baseline-selection">
        <span>Baseline model</span>

        <select
          value={baseline ?? ''}
          onChange={(event) =>
            onBaselineChange(
              event.target.value || null,
            )
          }
        >
          <option value="">No baseline</option>

          {models.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name || 'Unnamed model'}
            </option>
          ))}
        </select>
      </label>

      <p className="resource-detail">
        Baseline skill measures relative improvement
        in pooled RMSE. Each model is evaluated
        on the same chronological windows.
      </p>
    </div>
  )
}
