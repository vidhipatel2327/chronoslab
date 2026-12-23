import {
  Plus,
  Trash2,
  RotateCcw,
} from 'lucide-react'

import {
  NumericField,
} from '../../components/ui/ModelConfiguration'

import {
  defaultScenarios,
  describeScenario,
} from '../../utils/scenarios'

import type {
  ScenarioConfig,
  ScenarioOperation,
} from '../../types/scenarios'

export function ScenarioEditor({
  scenarios,
  onChange,
}: {
  scenarios: ScenarioConfig[]
  onChange: (value: ScenarioConfig[]) => void
}) {
  function update(
    index: number,
    changes: Partial<ScenarioConfig>,
  ) {
    onChange(
      scenarios.map((scenario, position) =>
        position === index
          ? { ...scenario, ...changes }
          : scenario,
      ),
    )
  }

  function addScenario() {
    if (scenarios.length >= 20) return

    let number = scenarios.length + 1

    while (
      scenarios.some(
        (item) => item.name === `Scenario ${number}`,
      )
    ) {
      number += 1
    }

    onChange([
      ...scenarios,
      {
        name: `Scenario ${number}`,
        operation: 'percentage',
        magnitude: 5,
        affected_observations: 24,
      },
    ])
  }

  return (
    <div className="scenario-editor">
      <div className="panel-heading">
        <div>
          <h2>Hypothetical scenarios</h2>
          <p>{scenarios.length} / 20 configured</p>
        </div>
      </div>

      {scenarios.map((scenario, index) => (
        <div
          className="scenario-config-card"
          key={index}
        >
          <div className="scenario-config-heading">
            <span className="eyebrow">
              Scenario {index + 1}
            </span>

            <button
              type="button"
              className="secondary-button"
              aria-label={`Remove scenario ${index + 1}`}
              disabled={scenarios.length === 1}
              onClick={() =>
                onChange(
                  scenarios.filter(
                    (_, position) =>
                      position !== index,
                  ),
                )
              }
            >
              <Trash2 size={15} />
            </button>
          </div>

          <label className="field">
            <span>Scenario name</span>

            <input
              required
              maxLength={100}
              value={scenario.name}
              onChange={(event) =>
                update(index, {
                  name: event.target.value,
                })
              }
            />
          </label>

          <label className="field">
            <span>Modification operation</span>

            <select
              value={scenario.operation}
              onChange={(event) =>
                update(index, {
                  operation:
                    event.target.value as ScenarioOperation,
                })
              }
            >
              <option value="percentage">
                Percentage change
              </option>

              <option value="absolute">
                Absolute change
              </option>

              <option value="replace">
                Replacement value
              </option>
            </select>
          </label>

          <div className="form-grid">
            <NumericField
              label={
                scenario.operation === 'percentage'
                  ? 'Change (%)'
                  : scenario.operation === 'replace'
                    ? 'Replacement value'
                    : 'Change (units)'
              }
              value={scenario.magnitude}
              step={0.1}
              onChange={(value) =>
                update(index, {
                  magnitude: value,
                })
              }
            />

            <NumericField
              label="Affected observations"
              value={scenario.affected_observations}
              min={1}
              max={10000}
              onChange={(value) =>
                update(index, {
                  affected_observations: value,
                })
              }
            />
          </div>

          <p className="resource-detail">
            {describeScenario(scenario)}
          </p>
        </div>
      ))}

      <button
        type="button"
        className="secondary-button"
        disabled={scenarios.length >= 20}
        onClick={addScenario}
      >
        <Plus size={16} />
        Add hypothetical scenario
      </button>

      <button
        type="button"
        className="secondary-button"
        onClick={() =>
          onChange(defaultScenarios())
        }
      >
        <RotateCcw size={16} />
        Restore default scenarios
      </button>
    </div>
  )
}
