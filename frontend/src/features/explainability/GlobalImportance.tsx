import { useState } from 'react'

import {
  BrainCircuit,
  Download,
} from 'lucide-react'

import {
  ScientificChart,
} from '../../components/charts/ScientificChart'

import {
  exportExplanationCsv,
  formatExplanationValue,
} from '../../utils/explainability'

import type {
  ShapResult,
} from '../../types/explainability'

export function GlobalImportance({
  result,
}: {
  result: ShapResult
}) {
  const [limit, setLimit] = useState(15)

  const ranked = [...result.global_importance].sort(
    (a, b) =>
      b.mean_absolute_shap -
      a.mean_absolute_shap,
  )

  const visible = ranked.slice(0, limit)

  function exportImportance() {
    exportExplanationCsv(
      'chronoslab-global-shap.csv',
      [
        [
          'rank',
          'feature',
          'mean_absolute_shap',
        ],
        ...ranked.map((item, index) => [
          index + 1,
          item.feature,
          item.mean_absolute_shap,
        ]),
      ],
    )
  }

  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <h2>Global SHAP intelligence</h2>
          <p>
            Mean absolute feature contributions
          </p>
        </div>

        <BrainCircuit size={20} />
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Displayed features</span>

          <select
            value={limit}
            onChange={(event) =>
              setLimit(Number(event.target.value))
            }
          >
            <option value={10}>Top 10</option>
            <option value={15}>Top 15</option>
            <option value={20}>Top 20</option>
            <option value={30}>Top 30</option>
            <option value={10000}>All features</option>
          </select>
        </label>
      </div>

      <ScientificChart
        height={Math.max(
          320,
          visible.length * 25 + 70,
        )}
        data={[
          {
            type: 'bar',
            orientation: 'h',
            x: visible.map(
              (item) => item.mean_absolute_shap,
            ),
            y: visible.map(
              (item) => item.feature,
            ),
            marker: {
              color: visible.map(
                (_, index) =>
                  index === 0
                    ? '#34d399'
                    : '#38bdf8',
              ),
            },
            hovertemplate:
              '%{y}<br>Mean |SHAP|: ' +
              '%{x:.6f}<extra></extra>',
          },
        ]}
        layout={{
          margin: {
            l: 180,
            r: 25,
            t: 15,
            b: 50,
          },
          xaxis: {
            title: {
              text: 'Mean absolute SHAP value',
            },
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
              <th>Rank</th>
              <th>Feature</th>
              <th>Mean |SHAP|</th>
            </tr>
          </thead>

          <tbody>
            {visible.map((item, index) => (
              <tr key={item.feature}>
                <td>{index + 1}</td>
                <td>{item.feature}</td>
                <td>
                  {formatExplanationValue(
                    item.mean_absolute_shap,
                    6,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="resource-detail">
        Showing {visible.length} of {ranked.length}
        {' '}features. Absolute importance measures
        contribution magnitude, not direction.
      </p>

      <button
        type="button"
        className="secondary-button"
        onClick={exportImportance}
      >
        <Download size={16} />
        Export global importance
      </button>
    </article>
  )
}
