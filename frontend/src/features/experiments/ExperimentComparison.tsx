import { Download, Trophy } from 'lucide-react'

import type {
  ExperimentComparisonResponse,
} from '../../types/experiments'

import {
  downloadExperimentFile,
  formatDuration,
  formatMetric,
} from '../../utils/experiments'

import { modelLabel } from '../../utils/models'

export function ExperimentComparison({
  result,
}: {
  result: ExperimentComparisonResponse
}) {
  const ranked = [...result.results].sort(
    (a, b) => a.value - b.value,
  )

  const best = ranked[0]

  const maximum = Math.max(
    0,
    ...ranked.map((item) => item.value),
  )

  if (!best) return null

  const tied = ranked.filter(
    (item) => item.value === best.value,
  )

  return (
    <section className="experiment-panel">
      <div className="experiment-panel-heading">
        <div>
          <h2>Experiment comparison intelligence</h2>
          <p>Backend-validated performance comparison</p>
        </div>

        <Trophy size={21} />
      </div>

      <div className="experiment-detail-metrics">
        <div className="experiment-detail-metric">
          <span>Best selected experiment</span>
          <strong>
            {tied.length > 1
              ? `${tied.length} experiments tied`
              : best.name}
          </strong>
          <small>Lowest selected metric</small>
        </div>

        <div className="experiment-detail-metric">
          <span>Best {result.metric.toUpperCase()}</span>
          <strong>{formatMetric(best.value)}</strong>
          <small>Among compared experiments</small>
        </div>

        <div className="experiment-detail-metric">
          <span>Compared experiments</span>
          <strong>{ranked.length}</strong>
          <small>Backend-compatible records</small>
        </div>
      </div>

      <div className="experiment-detail-section">
        <h3>Comparative performance</h3>

        <div className="experiment-comparison-bars">
          {ranked.map((item) => (
            <div
              className="experiment-comparison-bar-row"
              key={item.id}
            >
              <div className="experiment-comparison-label">
                <span>{item.name}</span>
                <strong>{formatMetric(item.value)}</strong>
              </div>

              <div className="experiment-bar-track">
                <div
                  className={
                    item.value === best.value
                      ? 'experiment-bar experiment-bar-best'
                      : 'experiment-bar'
                  }
                  style={{
                    width: `${
                      maximum > 0
                        ? item.value / maximum * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <p className="experiment-information">
          Metric: {result.metric.toUpperCase()}.
          Lower values indicate lower recorded error.
        </p>
      </div>

      <div className="experiment-table-scroll">
        <table className="experiment-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Experiment</th>
              <th>Model</th>
              <th>{result.metric.toUpperCase()}</th>
              <th>Duration</th>
            </tr>
          </thead>

          <tbody>
            {ranked.map((item) => (
              <tr key={item.id}>
                <td>
                  {ranked.findIndex(
                    (entry) => entry.value === item.value,
                  ) + 1}
                </td>
                <td>{item.name}</td>
                <td>{modelLabel(item.model)}</td>
                <td>{formatMetric(item.value)}</td>
                <td>{formatDuration(item.duration_seconds)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="experiment-information">
        Compatibility checks do not guarantee identical
        evaluation conditions or future forecasting accuracy.
        Review experiment configurations before drawing
        conclusions.
      </p>

      <button
        type="button"
        className="experiment-secondary-button"
        onClick={() =>
          downloadExperimentFile(
            'chronoslab-experiment-comparison.json',
            JSON.stringify(result, null, 2),
            'application/json',
          )
        }
      >
        <Download size={16} />
        Export comparison
      </button>
    </section>
  )
}
