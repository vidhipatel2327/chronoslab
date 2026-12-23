import { ReportActions } from '../reporting/ReportActions'
import { useState } from 'react'

import {
  Activity,
  Download,
  AlertTriangle,
  ShieldCheck,
  ChartColumn,
  Search,
} from 'lucide-react'

import type { Data } from 'plotly.js'

import type {
  AnomalyResponse,
} from '../../types/anomaly'

import {
  ScientificChart,
} from '../../components/charts/ScientificChart'

import {
  anomalyLabel,
} from '../../utils/anomaly'

const severityColors: Record<string, string> = {
  critical: '#fb7185',
  high: '#fb923c',
  medium: '#fbbf24',
  low: '#38bdf8',
}

function format(value: number) {
  return value.toLocaleString(undefined, {
    maximumFractionDigits: 3,
  })
}

function csvCell(value: unknown) {
  return '"' + String(value ?? '')
    .replaceAll('"', '""') + '"'
}

export function AnomalyResults({
  result,
}: {
  result: AnomalyResponse
}) {
  const detection = result.detection
  const history = result.history
  const anomalies = detection.anomalies

  const [severity, setSeverity] = useState('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('score')
  const [page, setPage] = useState(0)

  const pageSize = 25

  const severityCounts = Object.entries(
    anomalies.reduce<Record<string, number>>(
      (counts, point) => {
        counts[point.severity] =
          (counts[point.severity] ?? 0) + 1

        return counts
      },
      {},
    ),
  )

  const imputedPositions = result.observed_mask
    .map((observed, index) => observed ? -1 : index)
    .filter((index) => index >= 0)

  const filtered = anomalies
    .filter((point) =>
      severity === 'all' ||
      point.severity === severity,
    )
    .filter((point) => {
      const text = [
        point.timestamp,
        point.value,
        point.severity,
        ...point.methods,
      ].join(' ').toLowerCase()

      return text.includes(search.toLowerCase())
    })
    .sort((a, b) =>
      sort === 'score'
        ? b.score - a.score
        : a.position - b.position,
    )

  const pageCount = Math.max(
    1,
    Math.ceil(filtered.length / pageSize),
  )

  const visible = filtered.slice(
    page * pageSize,
    (page + 1) * pageSize,
  )

  const traces: Data[] = [
    {
      type: 'scattergl',
      mode: 'lines',
      name: 'Observed series',
      x: history.timestamps,
      y: history.values.map(
        (value, index) =>
          result.observed_mask[index] ? value : null,
      ),
      line: {
        color: '#38bdf8',
        width: 1.4,
      },
      connectgaps: false,
    },
  ]

  for (const [level] of severityCounts) {
    const points = anomalies.filter(
      (point) => point.severity === level,
    )

    traces.push({
      type: 'scattergl',
      mode: 'markers',
      name: `${level} detection`,
      x: points.map(
        (point) =>
          history.timestamps[point.position],
      ),
      y: points.map((point) => point.value),
      text: points.map(
        (point) =>
          `Score: ${point.score.toFixed(4)} | ` +
          `${point.methods.map(anomalyLabel).join(', ')}`,
      ),
      marker: {
        size: 9,
        color: severityColors[level] ?? '#94a3b8',
        symbol: 'diamond',
      },
      hovertemplate:
        '%{x}<br>Value: %{y:.3f}<br>%{text}<extra></extra>',
    })
  }

  if (imputedPositions.length) {
    traces.push({
      type: 'scattergl',
      mode: 'markers',
      name: 'Imputed observations',
      x: imputedPositions.map(
        (index) => history.timestamps[index],
      ),
      y: imputedPositions.map(
        (index) => history.values[index],
      ),
      marker: {
        color: '#94a3b8',
        size: 7,
        symbol: 'x',
      },
    })
  }

  function exportCsv(allObservations: boolean) {
    const header = [
      'timestamp',
      'value',
      'score',
      'detected',
      'evaluated',
      'original_observation',
      'severity',
      'methods',
    ]

    const byPosition = new Map(
      anomalies.map(
        (point) => [point.position, point],
      ),
    )

    const positions = allObservations
      ? history.timestamps.map((_, index) => index)
      : anomalies.map((point) => point.position)

    const rows = positions.map((index) => {
      const point = byPosition.get(index)

      return [
        history.timestamps[index],
        history.values[index],
        detection.valid_mask[index]
          ? detection.scores[index]
          : '',
        detection.valid_mask[index]
          ? detection.labels[index]
          : '',
        detection.valid_mask[index],
        result.observed_mask[index],
        point?.severity ?? '',
        point?.methods.join(';') ?? '',
      ].map(csvCell).join(',')
    })

    const blob = new Blob(
      [header.join(',') + '\n' + rows.join('\n')],
      { type: 'text/csv;charset=utf-8' },
    )

    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download =
      `chronoslab-${detection.method}-` +
      `${allObservations ? 'observations' : 'anomalies'}.csv`

    anchor.click()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="anomaly-results">
      <ReportActions
        result={result}
        report={{
          title: 'Anomaly Detection Analysis',
          subtitle: anomalyLabel(detection.method),
          sections: [
            {
              title: 'Executive summary',
              paragraphs: [
                `The selected method flagged ${detection.anomaly_count} of ${detection.evaluated_observations} evaluated observations.`,
                'Detected anomalies are candidates for investigation, not confirmed faults.',
              ],
            },
            {
              title: 'Detection metrics',
              metrics: [
                { label: 'Algorithm', value: detection.method },
                { label: 'Total observations', value: detection.observations },
                { label: 'Evaluated observations', value: detection.evaluated_observations },
                { label: 'Detected anomalies', value: detection.anomaly_count },
                { label: 'Detection rate (%)', value: detection.anomaly_percentage },
                { label: 'Imputed observations', value: result.imputed_observations },
                { label: 'Analysis mode', value: detection.metadata.analysis_mode },
                { label: 'Execution time (seconds)', value: detection.execution_seconds },
              ],
            },
            {
              title: 'Severity distribution',
              metrics: severityCounts.map(([label, value]) => ({
                label,
                value,
              })),
              paragraphs: [
                'Normalized detection scores are not anomaly probabilities.',
              ],
            },
          ],
        }}
      />

      <article className="panel batch2-note">
        <div className="eyebrow">RESULT INTERPRETATION</div>
        <h2>Understand your results</h2>

        <p>
          The selected detection algorithm flagged
          {' '}{detection.anomaly_count} of
          {' '}{detection.evaluated_observations}
          {' '}evaluated observations
          ({detection.anomaly_percentage.toFixed(3)}%).
        </p>

        <p>
          {detection.anomaly_count === 0
            ? 'No observations met the selected anomaly detection criteria. This does not guarantee that the dataset contains no unusual events.'
            : 'Review the flagged timestamps and severity scores to investigate unusual behavior.'}
        </p>

        <p>
          {result.imputed_observations} missing observations
          were filled during preprocessing.
        </p>

        <p>
          Detected anomalies are candidates for investigation,
          not confirmed faults or data errors.
        </p>
      </article>
      <div className="selected-dataset-header">
        <Activity size={22} />

        <div>
          <h2>{anomalyLabel(detection.method)}</h2>
          <p>
            Retrospective anomaly detection
          </p>
        </div>
      </div>

      <section className="metric-grid">
        {[
          {
            label: 'Analyzed observations',
            value: detection.observations.toLocaleString(),
            detail: 'Total analysis window',
          },
          {
            label: 'Detected anomalies',
            value: detection.anomaly_count.toLocaleString(),
            detail: 'Flagged by selected algorithm',
          },
          {
            label: 'Detection rate',
            value: `${detection.anomaly_percentage.toFixed(3)}%`,
            detail: 'Of evaluated observations',
          },
          {
            label: 'Execution time',
            value: `${detection.execution_seconds.toFixed(3)}s`,
            detail: 'Backend detection duration',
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
            <h2>Anomaly intelligence</h2>
            <p>
              Detected events across the analytical window
            </p>
          </div>

          <button
            className="secondary-button"
            onClick={() => exportCsv(false)}
          >
            <Download size={16} />
            Export anomalies
          </button>
        </div>

        <ScientificChart
          height={420}
          data={traces}
          layout={{
            hovermode: 'closest',
            xaxis: {
              type: 'date',
              gridcolor: '#223044',
              rangeslider: {
                visible: true,
              },
            },
            yaxis: {
              title: { text: 'Observed value' },
              gridcolor: '#223044',
              automargin: true,
            },
          }}
        />

        {detection.method === 'cusum' && (
          <p className="resource-detail">
            CUSUM detections represent potential cumulative
            changes rather than necessarily isolated spikes.
          </p>
        )}
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Anomaly score intelligence</h2>
            <p>Normalized backend detection scores</p>
          </div>

          <ChartColumn size={20} />
        </div>

        <ScientificChart
          height={300}
          data={[
            {
              type: 'scattergl',
              mode: 'lines',
              name: 'Anomaly score',
              x: history.timestamps,
              y: detection.scores.map(
                (score, index) =>
                  detection.valid_mask[index]
                    ? score
                    : null,
              ),
              line: {
                color: '#a78bfa',
                width: 1.4,
              },
              connectgaps: false,
            },
            {
              type: 'scattergl',
              mode: 'markers',
              name: 'Detected anomaly',
              x: anomalies.map(
                (point) =>
                  history.timestamps[point.position],
              ),
              y: anomalies.map(
                (point) => point.score,
              ),
              marker: {
                color: '#fb7185',
                size: 7,
              },
            },
          ]}
          layout={{
            yaxis: {
              title: { text: 'Normalized score' },
              gridcolor: '#223044',
              range: [0, 1.05],
            },
            xaxis: {
              type: 'date',
              gridcolor: '#223044',
            },
          }}
        />

        <p className="resource-detail">
          Normalized scores are not anomaly probabilities.
          Unevaluated observations are excluded from
          the score line.
        </p>
      </article>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Severity distribution</h2>
              <p>Backend-assigned anomaly severity</p>
            </div>

            <AlertTriangle size={20} />
          </div>

          {anomalies.length ? (
            <ScientificChart
              height={280}
              data={[
                {
                  type: 'pie',
                  labels: severityCounts.map(
                    ([level]) => level,
                  ),
                  values: severityCounts.map(
                    ([, count]) => count,
                  ),
                  hole: 0.65,
                  marker: {
                    colors: severityCounts.map(
                      ([level]) =>
                        severityColors[level] ?? '#94a3b8',
                    ),
                  },
                  textinfo: 'label+value',
                },
              ]}
              layout={{
                margin: {
                  l: 15,
                  r: 15,
                  t: 30,
                  b: 30,
                },
                showlegend: false,
              }}
            />
          ) : (
            <p className="empty-state">
              No anomalies were detected.
            </p>
          )}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Detection integrity</h2>
              <p>Observation coverage and validity</p>
            </div>

            <ShieldCheck size={20} />
          </div>

          <dl className="detail-grid">
            <dt>Total observations</dt>
            <dd>{detection.observations}</dd>

            <dt>Evaluated observations</dt>
            <dd>{detection.evaluated_observations}</dd>

            <dt>Unevaluated observations</dt>
            <dd>
              {detection.observations -
                detection.evaluated_observations}
            </dd>

            <dt>Imputed observations</dt>
            <dd>{result.imputed_observations}</dd>

            <dt>Detected anomalies</dt>
            <dd>{detection.anomaly_count}</dd>

            <dt>Analysis mode</dt>
            <dd>{detection.metadata.analysis_mode}</dd>
          </dl>

          {result.imputed_observations > 0 && (
            <div className="warning-banner">
              <AlertTriangle size={16} />

              {result.imputed_observations} missing
              observations were imputed by the backend.
            </div>
          )}
        </article>
      </section>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Detection method intelligence</h2>
            <p>Individual algorithm detection counts</p>
          </div>

          <Activity size={20} />
        </div>

        <ScientificChart
          height={280}
          data={[
            {
              type: 'bar',
              orientation: 'h',
              x: Object.values(
                detection.metadata.detection_counts,
              ),
              y: Object.keys(
                detection.metadata.detection_counts,
              ).map(anomalyLabel),
              marker: {
                color: '#38bdf8',
              },
            },
          ]}
          layout={{
            margin: {
              l: 150,
              r: 25,
              t: 20,
              b: 45,
            },
            xaxis: {
              title: { text: 'Detections' },
              gridcolor: '#223044',
            },
            yaxis: {
              automargin: true,
              autorange: 'reversed',
            },
          }}
        />

        {detection.method === 'ensemble' && (
          <p className="resource-detail">
            Individual method counts can overlap.
            Their sum is not the ensemble anomaly count.
          </p>
        )}
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Anomaly investigation</h2>
            <p>Inspect individual detected observations</p>
          </div>

          <Search size={20} />
        </div>

        <div className="control-row">
          <label>
            Search records

            <input
              type="text"
              placeholder="Timestamp, method, severity..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
            />
          </label>

          <label>
            Severity

            <select
              value={severity}
              onChange={(event) => {
                setSeverity(event.target.value)
                setPage(0)
              }}
            >
              <option value="all">All severities</option>

              {severityCounts.map(([level]) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>

          <label>
            Sort by

            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value)
                setPage(0)
              }}
            >
              <option value="score">
                Highest score
              </option>

              <option value="time">
                Chronological
              </option>
            </select>
          </label>
        </div>

        <div className="table-scroll preview-scroll">
          <table className="data-table preview-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Value</th>
                <th>Score</th>
                <th>Severity</th>
                <th>Methods</th>
                <th>Source</th>
              </tr>
            </thead>

            <tbody>
              {visible.map((point) => (
                <tr key={point.position}>
                  <td className="mono">
                    {point.timestamp}
                  </td>

                  <td>{format(point.value)}</td>

                  <td>{point.score.toFixed(4)}</td>

                  <td>
                    <span
                      className="severity-tag"
                      style={{
                        color:
                          severityColors[point.severity] ??
                          '#94a3b8',
                      }}
                    >
                      {point.severity}
                    </span>
                  </td>

                  <td>
                    {point.methods.map(anomalyLabel)
                      .join(', ')}
                  </td>

                  <td>
                    {result.observed_mask[point.position]
                      ? 'Observed'
                      : 'Imputed'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!filtered.length && (
          <p className="empty-state">
            No matching anomaly records.
          </p>
        )}

        <div className="pagination">
          <span>
            {filtered.length} matching detections
          </span>

          <div className="pagination-actions">
            <button
              className="secondary-button"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>

            <span>{page + 1} / {pageCount}</span>

            <button
              className="secondary-button"
              disabled={page + 1 >= pageCount}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>

        <button
          className="secondary-button full-export-button"
          onClick={() => exportCsv(true)}
        >
          <Download size={16} />
          Export all scored observations
        </button>
      </article>
    </div>
  )
}
