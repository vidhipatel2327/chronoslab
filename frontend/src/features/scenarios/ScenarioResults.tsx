import { useState } from 'react'

import {
  Activity,
  Download,
  ChartColumn,
  SlidersHorizontal,
} from 'lucide-react'

import {
  ScientificChart,
} from '../../components/charts/ScientificChart'

import {
  exportExplanationCsv,
  formatExplanationValue,
  signedValue,
} from '../../utils/explainability'

import {
  scenarioColors,
  describeScenario,
  mean,
} from '../../utils/scenarios'

import { modelLabel } from '../../utils/models'

import type {
  ScenarioResponse,
} from '../../types/scenarios'

export function ScenarioResults({
  result,
}: {
  result: ScenarioResponse
}) {
  const [selected, setSelected] = useState(0)

  const scenario = result.scenarios[selected]

  const baselineMean = mean(result.baseline)

  const largest = [...result.scenarios].sort(
    (a, b) =>
      b.maximum_absolute_change -
      a.maximum_absolute_change,
  )[0]

  function exportPredictions() {
    exportExplanationCsv(
      'chronoslab-scenario-forecasts.csv',
      [
        [
          'timestamp',
          'scenario',
          'baseline',
          'prediction',
          'difference',
        ],
        ...result.scenarios.flatMap((item) =>
          result.timestamps.map(
            (timestamp, index) => [
              timestamp,
              item.scenario.name,
              result.baseline[index],
              item.predictions[index],
              item.difference[index],
            ],
          ),
        ),
      ],
    )
  }

  function exportSummary() {
    exportExplanationCsv(
      'chronoslab-scenario-summary.csv',
      [
        [
          'scenario',
          'operation',
          'magnitude',
          'affected_observations',
          'baseline_mean',
          'mean_prediction',
          'mean_change',
          'percentage_change',
          'maximum_absolute_change',
        ],
        ...result.scenarios.map((item) => [
          item.scenario.name,
          item.scenario.operation,
          item.scenario.magnitude,
          item.scenario.affected_observations,
          baselineMean,
          item.mean_prediction,
          item.mean_change,
          item.percentage_change,
          item.maximum_absolute_change,
        ]),
      ],
    )
  }

  return (
    <div className="scenario-results">
      <div className="selected-dataset-header">
        <SlidersHorizontal size={24} />

        <div>
          <h2>{modelLabel(result.model)}</h2>
          <p>Fixed-model historical perturbation</p>
        </div>
      </div>

      <section className="metric-grid">
        {[
          {
            label: 'Baseline forecast mean',
            value: formatExplanationValue(
              baselineMean,
            ),
            detail: 'Unmodified historical conditions',
          },
          {
            label: 'Simulated scenarios',
            value: result.scenarios.length,
            detail: 'Hypothetical modifications',
          },
          {
            label: 'Forecast horizon',
            value: result.horizon,
            detail: 'Predicted observations',
          },
          {
            label: 'Largest absolute change',
            value: formatExplanationValue(
              largest?.maximum_absolute_change,
            ),
            detail: largest?.scenario.name ?? 'Unavailable',
          },
        ].map((item) => (
          <article
            className="metric-card"
            key={item.label}
          >
            <div className="metric-top">
              {item.label}
            </div>

            <div className="metric-value">
              {item.value}
            </div>

            <div className="metric-description">
              {item.detail}
            </div>
          </article>
        ))}
      </section>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Scenario forecast comparison</h2>
            <p>
              Baseline and hypothetical predictions
            </p>
          </div>

          <Activity size={20} />
        </div>

        <ScientificChart
          height={440}
          data={[
            {
              type: 'scatter',
              mode: 'lines',
              name: 'Baseline',
              x: result.timestamps,
              y: result.baseline,
              line: {
                color: '#38bdf8',
                width: 3,
              },
            },
            ...result.scenarios.map(
              (item, index) => ({
                type: 'scatter' as const,
                mode: 'lines' as const,
                name: item.scenario.name,
                x: result.timestamps,
                y: item.predictions,
                line: {
                  color: scenarioColors[
                    index % scenarioColors.length
                  ],
                  width: 2,
                  dash: 'dash' as const,
                },
              }),
            ),
          ]}
          layout={{
            hovermode: 'x unified',
            xaxis: {
              title: { text: 'Forecast timestamp' },
              gridcolor: '#223044',
            },
            yaxis: {
              title: { text: 'Predicted value' },
              gridcolor: '#223044',
            },
            legend: {
              orientation: 'h',
              y: 1.15,
            },
          }}
        />

        <button
          type="button"
          className="secondary-button"
          onClick={exportPredictions}
        >
          <Download size={16} />
          Export scenario forecasts
        </button>
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Scenario impact intelligence</h2>
            <p>
              Mean forecast changes relative to baseline
            </p>
          </div>

          <ChartColumn size={20} />
        </div>

        <ScientificChart
          height={Math.max(
            300,
            result.scenarios.length * 45 + 70,
          )}
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: result.scenarios.map(
                (item) => item.scenario.name,
              ),
              x: result.scenarios.map(
                (item) => item.mean_change,
              ),
              marker: {
                color: result.scenarios.map(
                  (item) =>
                    item.mean_change >= 0
                      ? '#34d399'
                      : '#fb7185',
                ),
              },
            },
          ]}
          layout={{
            margin: {
              l: 150,
              r: 30,
              t: 20,
              b: 50,
            },
            xaxis: {
              title: { text: 'Mean forecast change' },
              zeroline: true,
              zerolinecolor: '#64748b',
              gridcolor: '#223044',
            },
            yaxis: {
              autorange: 'reversed',
              automargin: true,
            },
          }}
        />

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Forecast mean</th>
                <th>Mean change</th>
                <th>Change (%)</th>
                <th>Max deviation</th>
              </tr>
            </thead>

            <tbody>
              {result.scenarios.map((item, index) => (
                <tr key={index}>
                  <td>{item.scenario.name}</td>

                  <td>
                    {formatExplanationValue(
                      item.mean_prediction,
                    )}
                  </td>

                  <td
                    style={{
                      color: item.mean_change >= 0
                        ? '#34d399'
                        : '#fb7185',
                    }}
                  >
                    {signedValue(item.mean_change)}
                  </td>

                  <td>
                    {item.percentage_change == null
                      ? '—'
                      : `${signedValue(
                          item.percentage_change,
                        )}%`}
                  </td>

                  <td>
                    {formatExplanationValue(
                      item.maximum_absolute_change,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={exportSummary}
        >
          <Download size={16} />
          Export scenario summary
        </button>
      </article>

      {scenario && (
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Individual scenario investigation</h2>
              <p>
                Inspect forecast differences by timestamp
              </p>
            </div>

            <Activity size={20} />
          </div>

          <label className="field">
            <span>Selected scenario</span>

            <select
              value={selected}
              onChange={(event) =>
                setSelected(Number(event.target.value))
              }
            >
              {result.scenarios.map((item, index) => (
                <option key={index} value={index}>
                  {item.scenario.name}
                </option>
              ))}
            </select>
          </label>

          <p className="resource-detail">
            {describeScenario(scenario.scenario)}
          </p>

          <ScientificChart
            height={350}
            data={[
              {
                type: 'bar',
                x: result.timestamps,
                y: scenario.difference,
                marker: {
                  color: scenario.difference.map(
                    (value) =>
                      value >= 0
                        ? '#34d399'
                        : '#fb7185',
                  ),
                },
              },
            ]}
            layout={{
              xaxis: {
                title: { text: 'Forecast timestamp' },
                gridcolor: '#223044',
              },
              yaxis: {
                title: { text: 'Scenario minus baseline' },
                zeroline: true,
                zerolinecolor: '#64748b',
                gridcolor: '#223044',
              },
            }}
          />

          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Baseline</th>
                  <th>Scenario</th>
                  <th>Difference</th>
                </tr>
              </thead>

              <tbody>
                {result.timestamps.map(
                  (timestamp, index) => (
                    <tr key={index}>
                      <td>{timestamp}</td>

                      <td>
                        {formatExplanationValue(
                          result.baseline[index],
                        )}
                      </td>

                      <td>
                        {formatExplanationValue(
                          scenario.predictions[index],
                        )}
                      </td>

                      <td>
                        {signedValue(
                          scenario.difference[index],
                        )}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </article>
      )}

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Simulation integrity</h2>
            <p>Methodology and interpretation</p>
          </div>
        </div>

        <dl className="detail-grid">
          <dt>Simulation mode</dt>
          <dd>{result.mode.replaceAll('_', ' ')}</dd>

          <dt>Model retrained per scenario</dt>
          <dd>No</dd>

          <dt>Forecast observations</dt>
          <dd>{result.horizon}</dd>

          <dt>Scenario count</dt>
          <dd>{result.scenarios.length}</dd>
        </dl>

        <div className="analysis-notice">
          {result.interpretation}
        </div>

        <p className="resource-detail">
          A trained model can respond nonlinearly
          or counterintuitively to historical
          modifications. These results are not
          guaranteed real-world outcomes.
        </p>
      </article>
    </div>
  )
}
