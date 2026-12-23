import { useState } from 'react'

import {
  ChartColumn,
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
  PermutationResult,
} from '../../types/explainability'

export function PermutationImportance({
  result,
}: {
  result: PermutationResult
}) {
  const [limit, setLimit] = useState(15)

  const ranked = [...result.importance].sort(
    (a, b) => b.importance - a.importance,
  )

  const visible = ranked.slice(0, limit)

  function exportImportance() {
    exportExplanationCsv(
      'chronoslab-permutation-importance.csv',
      [
        [
          'feature',
          'rmse_increase',
          'standard_deviation',
        ],
        ...ranked.map((item) => [
          item.feature,
          item.importance,
          item.standard_deviation,
        ]),
      ],
    )
  }

  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <h2>Permutation feature importance</h2>
          <p>
            Model sensitivity to shuffled features
          </p>
        </div>

        <ChartColumn size={20} />
      </div>

      <dl className="detail-grid">
        <dt>Scoring method</dt>
        <dd>{result.scoring}</dd>

        <dt>Evaluated observations</dt>
        <dd>{result.observations}</dd>

        <dt>Repetitions</dt>
        <dd>{result.repeats}</dd>
      </dl>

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
          <option value={10000}>All features</option>
        </select>
      </label>

      <ScientificChart
        height={Math.max(
          320,
          visible.length * 25 + 70,
        )}
        data={[
          {
            type: 'bar',
            orientation: 'h',
            y: visible.map(
              (item) => item.feature,
            ),
            x: visible.map(
              (item) => item.importance,
            ),
            error_x: {
              type: 'data',
              array: visible.map(
                (item) =>
                  item.standard_deviation,
              ),
              visible: true,
              color: '#94a3b8',
              thickness: 1.2,
            },
            marker: {
              color: visible.map((item) =>
                item.importance >= 0
                  ? '#a78bfa'
                  : '#fb7185',
              ),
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
            title: { text: result.scoring },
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
              <th>Feature</th>
              <th>Importance</th>
              <th>Std dev</th>
            </tr>
          </thead>

          <tbody>
            {visible.map((item) => (
              <tr key={item.feature}>
                <td>{item.feature}</td>

                <td>
                  {formatExplanationValue(
                    item.importance,
                    6,
                  )}
                </td>

                <td>
                  {formatExplanationValue(
                    item.standard_deviation,
                    6,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="resource-detail">
        Error bars show variation across
        permutation repetitions, not confidence
        intervals. Correlated features can affect
        importance estimates.
      </p>

      <button
        type="button"
        className="secondary-button"
        onClick={exportImportance}
      >
        <Download size={16} />
        Export permutation importance
      </button>
    </article>
  )
}
