import { useState } from 'react'

import {
  Activity,
  Download,
} from 'lucide-react'

import {
  ScientificChart,
} from '../../components/charts/ScientificChart'

import {
  createWaterfall,
  rankContributions,
  signedValue,
  formatExplanationValue,
  exportExplanationCsv,
} from '../../utils/explainability'

import type {
  ShapResult,
} from '../../types/explainability'

export function LocalExplanation({
  result,
}: {
  result: ShapResult
}) {
  const [index, setIndex] = useState(0)
  const [limit, setLimit] = useState(10)

  const explanation =
    result.local_explanations[index]

  if (!explanation) {
    return (
      <article className="panel">
        No individual explanations available.
      </article>
    )
  }

  const ranked = rankContributions(explanation)

  const visible = ranked.slice(0, limit)

  const waterfall = createWaterfall(
    explanation,
    limit,
  )

  const positive = ranked.reduce(
    (sum, item) =>
      sum + Math.max(0, item.contribution),
    0,
  )

  const negative = ranked.reduce(
    (sum, item) =>
      sum + Math.min(0, item.contribution),
    0,
  )

  function exportLocal() {
    exportExplanationCsv(
      `chronoslab-explanation-${index + 1}.csv`,
      [
        [
          'observation',
          'feature',
          'preprocessed_value',
          'shap_contribution',
          'base_value',
          'prediction',
        ],
        ...ranked.map((item) => [
          index + 1,
          item.feature,
          item.value,
          item.contribution,
          explanation.base_value,
          explanation.prediction,
        ]),
      ],
    )
  }

  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <h2>Individual prediction investigation</h2>
          <p>
            Understand individual feature contributions
          </p>
        </div>

        <Activity size={20} />
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Explained observation</span>

          <select
            value={index}
            onChange={(event) =>
              setIndex(Number(event.target.value))
            }
          >
            {result.local_explanations.map(
              (item, position) => (
                <option
                  key={position}
                  value={position}
                >
                  Observation {position + 1}
                  {' — '}
                  {item.prediction.toFixed(3)}
                </option>
              ),
            )}
          </select>
        </label>

        <label className="field">
          <span>Displayed contributions</span>

          <select
            value={limit}
            onChange={(event) =>
              setLimit(Number(event.target.value))
            }
          >
            <option value={5}>Top 5</option>
            <option value={10}>Top 10</option>
            <option value={15}>Top 15</option>
            <option value={20}>Top 20</option>
          </select>
        </label>
      </div>

      <div className="explanation-metrics">
        {[
          {
            label: 'Base prediction',
            value: explanation.base_value,
          },
          {
            label: 'Model prediction',
            value: explanation.prediction,
          },
          {
            label: 'Positive contributions',
            value: positive,
          },
          {
            label: 'Negative contributions',
            value: negative,
          },
        ].map((item) => (
          <div
            className="explanation-metric"
            key={item.label}
          >
            <span>{item.label}</span>
            <strong>
              {formatExplanationValue(item.value)}
            </strong>
          </div>
        ))}
      </div>

      <h3>SHAP contribution waterfall</h3>

      <ScientificChart
        height={Math.max(
          420,
          waterfall.labels.length * 30 + 70,
        )}
        data={[
          {
            type: 'waterfall',
            orientation: 'h',
            y: waterfall.labels,
            x: waterfall.values,
            measure: waterfall.measures,
            increasing: {
              marker: { color: '#38bdf8' },
            },
            decreasing: {
              marker: { color: '#fb7185' },
            },
            totals: {
              marker: { color: '#a78bfa' },
            },
            connector: {
              line: { color: '#64748b' },
            },
          },
        ]}
        layout={{
          margin: {
            l: 180,
            r: 30,
            t: 20,
            b: 50,
          },
          xaxis: {
            title: { text: 'Prediction value' },
            gridcolor: '#223044',
          },
          yaxis: {
            autorange: 'reversed',
            automargin: true,
          },
          showlegend: false,
        }}
      />

      <h3>Signed feature contributions</h3>

      <ScientificChart
        height={Math.max(
          300,
          visible.length * 27 + 60,
        )}
        data={[
          {
            type: 'bar',
            orientation: 'h',
            y: visible.map(
              (item) => item.feature,
            ),
            x: visible.map(
              (item) => item.contribution,
            ),
            marker: {
              color: visible.map((item) =>
                item.contribution >= 0
                  ? '#38bdf8'
                  : '#fb7185',
              ),
            },
          },
        ]}
        layout={{
          margin: {
            l: 180,
            r: 30,
            t: 15,
            b: 50,
          },
          xaxis: {
            title: { text: 'SHAP contribution' },
            gridcolor: '#223044',
            zeroline: true,
            zerolinecolor: '#64748b',
          },
          yaxis: {
            autorange: 'reversed',
            automargin: true,
          },
        }}
      />

      <dl className="detail-grid">
        <dt>Base value</dt>
        <dd>
          {formatExplanationValue(
            explanation.base_value,
          )}
        </dd>

        <dt>Net contribution</dt>
        <dd>{signedValue(positive + negative)}</dd>

        <dt>Reconstructed prediction</dt>
        <dd>
          {formatExplanationValue(
            explanation.base_value +
            positive +
            negative,
          )}
        </dd>

        <dt>Model prediction</dt>
        <dd>
          {formatExplanationValue(
            explanation.prediction,
          )}
        </dd>

        <dt>Reconstruction error</dt>
        <dd>
          {formatExplanationValue(
            explanation.reconstruction_error,
          )}
        </dd>
      </dl>

      <h3>Feature contribution details</h3>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Feature</th>
              <th>Preprocessed value</th>
              <th>SHAP contribution</th>
            </tr>
          </thead>

          <tbody>
            {visible.map((item) => (
              <tr key={item.feature}>
                <td>{item.feature}</td>

                <td>
                  {formatExplanationValue(
                    item.value,
                    6,
                  )}
                </td>

                <td
                  style={{
                    color: item.contribution >= 0
                      ? '#38bdf8'
                      : '#fb7185',
                  }}
                >
                  {signedValue(
                    item.contribution,
                    6,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="resource-detail">
        Feature values represent the preprocessed
        model input space, not necessarily the
        original measurement units.
      </p>

      <button
        type="button"
        className="secondary-button"
        onClick={exportLocal}
      >
        <Download size={16} />
        Export individual explanation
      </button>
    </article>
  )
}
