import { useState } from 'react'

import { ChartColumn } from 'lucide-react'

import {
  ScientificChart,
} from '../../components/charts/ScientificChart'

import type {
  ShapResult,
} from '../../types/explainability'

export function ContributionDistribution({
  result,
}: {
  result: ShapResult
}) {
  const [feature, setFeature] = useState(
    result.global_importance[0]?.feature ?? '',
  )

  const points = result.local_explanations.flatMap(
    (item, index) =>
      item.contributions
        .filter((entry) => entry.feature === feature)
        .map((entry) => ({
          ...entry,
          observation: index + 1,
        })),
  )

  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <h2>Feature contribution distribution</h2>
          <p>
            Feature behavior across explained observations
          </p>
        </div>

        <ChartColumn size={20} />
      </div>

      <label className="field">
        <span>Forecasting feature</span>

        <select
          value={feature}
          onChange={(event) =>
            setFeature(event.target.value)
          }
        >
          {result.global_importance.map((item) => (
            <option
              key={item.feature}
              value={item.feature}
            >
              {item.feature}
            </option>
          ))}
        </select>
      </label>

      <ScientificChart
        height={350}
        data={[
          {
            type: 'scatter',
            mode: 'markers',
            x: points.map((item) => item.value),
            y: points.map(
              (item) => item.contribution,
            ),
            text: points.map(
              (item) =>
                `Observation ${item.observation}`,
            ),
            marker: {
              size: 9,
              color: points.map((item) =>
                item.contribution >= 0
                  ? '#38bdf8'
                  : '#fb7185',
              ),
              opacity: 0.85,
            },
            hovertemplate:
              '%{text}<br>Feature: %{x:.4f}' +
              '<br>SHAP: %{y:.4f}<extra></extra>',
          },
        ]}
        layout={{
          xaxis: {
            title: {
              text: 'Preprocessed feature value',
            },
            gridcolor: '#223044',
          },
          yaxis: {
            title: { text: 'SHAP contribution' },
            gridcolor: '#223044',
            zeroline: true,
            zerolinecolor: '#64748b',
          },
        }}
      />

      <ScientificChart
        height={240}
        data={[
          {
            type: 'histogram',
            x: points.map(
              (item) => item.contribution,
            ),
            marker: { color: '#a78bfa' },
            nbinsx: 15,
          },
        ]}
        layout={{
          xaxis: {
            title: { text: 'SHAP contribution' },
            gridcolor: '#223044',
          },
          yaxis: {
            title: { text: 'Frequency' },
            gridcolor: '#223044',
          },
          bargap: 0.08,
        }}
      />

      <p className="resource-detail">
        Based on {points.length} explained observations.
        These relationships describe model behavior
        and do not establish causation.
      </p>
    </article>
  )
}
