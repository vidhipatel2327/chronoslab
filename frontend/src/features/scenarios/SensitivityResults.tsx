import {
  Activity,
  Download,
  ChartColumn,
} from 'lucide-react'

import {
  ScientificChart,
} from '../../components/charts/ScientificChart'

import {
  exportExplanationCsv,
  formatExplanationValue,
  signedValue,
} from '../../utils/explainability'

import { modelLabel } from '../../utils/models'

import type {
  SensitivityResponse,
} from '../../types/scenarios'

export function SensitivityResults({
  result,
}: {
  result: SensitivityResponse
}) {
  const points = [...result.sensitivity].sort(
    (a, b) =>
      a.input_change_percentage -
      b.input_change_percentage,
  )

  function exportSensitivity() {
    exportExplanationCsv(
      'chronoslab-sensitivity-analysis.csv',
      [
        [
          'input_change_percentage',
          'forecast_mean',
          'forecast_change',
          'forecast_change_percentage',
          'baseline_mean',
          'affected_observations',
          'horizon',
        ],
        ...points.map((item) => [
          item.input_change_percentage,
          item.forecast_mean,
          item.forecast_change,
          item.forecast_change_percentage,
          result.baseline_mean,
          result.affected_observations,
          result.horizon,
        ]),
      ],
    )
  }

  return (
    <div className="scenario-results">
      <div className="selected-dataset-header">
        <Activity size={24} />

        <div>
          <h2>{modelLabel(result.model)}</h2>
          <p>Historical sensitivity analysis</p>
        </div>
      </div>

      <section className="metric-grid">
        {[
          {
            label: 'Baseline forecast mean',
            value: formatExplanationValue(
              result.baseline_mean,
            ),
          },
          {
            label: 'Sensitivity levels',
            value: points.length,
          },
          {
            label: 'Affected observations',
            value: result.affected_observations,
          },
          {
            label: 'Forecast horizon',
            value: result.horizon,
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
          </article>
        ))}
      </section>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Sensitivity intelligence</h2>
            <p>
              Forecast response to historical changes
            </p>
          </div>

          <Activity size={20} />
        </div>

        <ScientificChart
          height={400}
          data={[
            {
              type: 'scatter',
              mode: 'lines+markers',
              name: 'Model response',
              x: points.map(
                (item) =>
                  item.input_change_percentage,
              ),
              y: points.map(
                (item) => item.forecast_mean,
              ),
              line: {
                color: '#a78bfa',
                width: 3,
              },
              marker: {
                size: 9,
                color: '#a78bfa',
              },
            },
            {
              type: 'scatter',
              mode: 'lines',
              name: 'Baseline',
              x: points.map(
                (item) =>
                  item.input_change_percentage,
              ),
              y: points.map(
                () => result.baseline_mean,
              ),
              line: {
                color: '#38bdf8',
                dash: 'dash',
              },
            },
          ]}
          layout={{
            hovermode: 'x unified',
            xaxis: {
              title: {
                text: 'Historical change (%)',
              },
              gridcolor: '#223044',
              zeroline: true,
            },
            yaxis: {
              title: {
                text: 'Mean forecast value',
              },
              gridcolor: '#223044',
            },
          }}
        />

        <p className="resource-detail">
          Lines connect evaluated sensitivity levels.
          Intermediate values have not necessarily
          been evaluated by the model.
        </p>
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Relative response intelligence</h2>
            <p>
              Percentage change in forecast mean
            </p>
          </div>

          <ChartColumn size={20} />
        </div>

        <ScientificChart
          height={350}
          data={[
            {
              type: 'bar',
              x: points.map(
                (item) =>
                  item.input_change_percentage,
              ),
              y: points.map(
                (item) =>
                  item.forecast_change_percentage,
              ),
              marker: {
                color: points.map(
                  (item) =>
                    (item.forecast_change_percentage ?? 0) >= 0
                      ? '#34d399'
                      : '#fb7185',
                ),
              },
            },
          ]}
          layout={{
            xaxis: {
              title: {
                text: 'Historical change (%)',
              },
              gridcolor: '#223044',
            },
            yaxis: {
              title: {
                text: 'Forecast change (%)',
              },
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
                <th>Historical change</th>
                <th>Forecast mean</th>
                <th>Forecast change</th>
                <th>Relative change</th>
              </tr>
            </thead>

            <tbody>
              {points.map((item, index) => (
                <tr key={index}>
                  <td>
                    {signedValue(
                      item.input_change_percentage,
                    )}%
                  </td>

                  <td>
                    {formatExplanationValue(
                      item.forecast_mean,
                    )}
                  </td>

                  <td>
                    {signedValue(
                      item.forecast_change,
                    )}
                  </td>

                  <td>
                    {item.forecast_change_percentage == null
                      ? '—'
                      : `${signedValue(
                          item.forecast_change_percentage,
                        )}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={exportSensitivity}
        >
          <Download size={16} />
          Export sensitivity analysis
        </button>

        <div className="analysis-notice">
          {result.interpretation}
        </div>
      </article>
    </div>
  )
}
