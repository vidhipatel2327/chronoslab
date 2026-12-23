import { useState } from 'react'
import {
  ChartLine,
  ChartColumn,
  Grid3X3,
  Activity,
} from 'lucide-react'

import { ScientificChart } from '../../components/charts/ScientificChart'

import {
  useCorrelations,
  useDistribution,
  useDatasetPreview,
} from '../../hooks/useDatasets'

import { getErrorMessage } from '../../api/client'
import type { DatasetProfile } from '../../types/datasets'

export function DatasetCharts({
  datasetId,
  profile,
}: {
  datasetId: string
  profile: DatasetProfile
}) {
  const [column, setColumn] = useState(
    profile.numeric_columns[0] ?? '',
  )

  const [method, setMethod] = useState('pearson')
  const [bins, setBins] = useState(30)

  const correlations = useCorrelations(datasetId, method)
  const distribution = useDistribution(datasetId, column, bins)

  const preview = useDatasetPreview(
    datasetId,
    500,
    Math.max(0, profile.row_count - 500),
  )

  const rows = preview.data?.rows ?? []
  const timestampColumn = profile.timestamp?.column

  const xValues = rows.map((row, index) =>
    timestampColumn
      ? String(row[timestampColumn])
      : (preview.data?.offset ?? 0) + index + 1,
  )

  const yValues = rows.map((row) =>
    typeof row[column] === 'number'
      ? row[column] as number
      : null,
  )

  const histogram = distribution.data?.histogram

  const centers = histogram?.counts.map(
    (_, index) =>
      (histogram.edges[index] + histogram.edges[index + 1]) / 2,
  ) ?? []

  const widths = histogram?.counts.map(
    (_, index) =>
      histogram.edges[index + 1] - histogram.edges[index],
  ) ?? []

  if (!profile.numeric_columns.length) {
    return (
      <article className="panel empty-state">
        No numeric variables are available for statistical charts.
      </article>
    )
  }

  return (
    <div className="chart-workspace">
      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Observation intelligence</h2>
            <p>Last 500 rows in stored dataset order</p>
          </div>
          <ChartLine size={20} />
        </div>

        <div className="control-row">
          <label>
            Numeric variable
            <select
              value={column}
              onChange={(event) => setColumn(event.target.value)}
            >
              {profile.numeric_columns.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {preview.isPending && (
          <p className="empty-state">Loading observations…</p>
        )}

        {preview.isError && (
          <p className="error-banner">
            {getErrorMessage(preview.error)}
          </p>
        )}

        {preview.isSuccess && (
          <ScientificChart
            height={340}
            data={[
              {
                type: 'scatter',
                mode: 'lines',
                x: xValues,
                y: yValues,
                name: column,
                line: {
                  color: '#38bdf8',
                  width: 1.6,
                },
                fill: 'tozeroy',
                fillcolor: 'rgba(56,189,248,0.07)',
                connectgaps: false,
              },
            ]}
            layout={{
              xaxis: {
                type: timestampColumn ? 'date' : 'linear',
                gridcolor: '#223044',
                automargin: true,
              },
              yaxis: {
                title: { text: column },
                gridcolor: '#223044',
                automargin: true,
              },
            }}
          />
        )}
      </article>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Correlation intelligence</h2>
              <p>Relationships between numeric variables</p>
            </div>
            <Grid3X3 size={20} />
          </div>

          <div className="control-row">
            <label>
              Correlation method
              <select
                value={method}
                onChange={(event) => setMethod(event.target.value)}
              >
                <option value="pearson">Pearson</option>
                <option value="spearman">Spearman</option>
                <option value="kendall">Kendall</option>
              </select>
            </label>
          </div>

          {correlations.isPending && (
            <p className="empty-state">Calculating correlations…</p>
          )}

          {correlations.isError && (
            <p className="error-banner">
              {getErrorMessage(correlations.error)}
            </p>
          )}

          {correlations.data && (
            <ScientificChart
              height={340}
              data={[
                {
                  type: 'heatmap',
                  x: correlations.data.columns,
                  y: correlations.data.columns,
                  z: correlations.data.matrix,
                  zmin: -1,
                  zmax: 1,
                  colorscale: [
                    [0, '#7c3aed'],
                    [0.5, '#182334'],
                    [1, '#0891b2'],
                  ],
                  text: correlations.data.matrix.map(
                    (row) => row.map(
                      (value) => value?.toFixed(3) ?? 'N/A',
                    ),
                  ),
                  texttemplate: '%{text}',
                  hovertemplate:
                    '%{x} / %{y}<br>Correlation: %{z:.4f}<extra></extra>',
                },
              ]}
              layout={{
                margin: {
                  l: 110,
                  r: 25,
                  t: 20,
                  b: 80,
                },
                yaxis: {
                  autorange: 'reversed',
                  automargin: true,
                },
                xaxis: {
                  automargin: true,
                },
              }}
            />
          )}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Distribution intelligence</h2>
              <p>Frequency and statistical outliers</p>
            </div>
            <ChartColumn size={20} />
          </div>

          <div className="control-row">
            <label>
              Histogram bins
              <select
                value={bins}
                onChange={(event) => setBins(Number(event.target.value))}
              >
                {[10, 20, 30, 50, 100].map((value) => (
                  <option key={value} value={value}>
                    {value} bins
                  </option>
                ))}
              </select>
            </label>
          </div>

          {distribution.isPending && (
            <p className="empty-state">Calculating distribution…</p>
          )}

          {distribution.isError && (
            <p className="error-banner">
              {getErrorMessage(distribution.error)}
            </p>
          )}

          {distribution.data && (
            <>
              <ScientificChart
                height={290}
                data={[
                  {
                    type: 'bar',
                    x: centers,
                    y: histogram?.counts ?? [],
                    width: widths,
                    marker: {
                      color: '#a78bfa',
                      line: {
                        color: '#101925',
                        width: 1,
                      },
                    },
                    name: column,
                    hovertemplate:
                      'Bin center: %{x:.3f}<br>Count: %{y}<extra></extra>',
                  },
                ]}
                layout={{
                  bargap: 0,
                  xaxis: {
                    title: { text: column },
                    gridcolor: '#223044',
                  },
                  yaxis: {
                    title: { text: 'Frequency' },
                    gridcolor: '#223044',
                  },
                }}
              />

              <dl className="detail-grid">
                <dt>Mean</dt>
                <dd>{distribution.data.mean.toFixed(3)}</dd>

                <dt>Median</dt>
                <dd>{distribution.data.median.toFixed(3)}</dd>

                <dt>IQR outliers</dt>
                <dd>{distribution.data.outlier_count}</dd>

                <dt>Outlier percentage</dt>
                <dd>
                  {distribution.data.outlier_percentage.toFixed(3)}%
                </dd>
              </dl>
            </>
          )}
        </article>
      </section>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Missing-value intelligence</h2>
            <p>Completeness across dataset variables</p>
          </div>
          <Activity size={20} />
        </div>

        <ScientificChart
          height={280}
          data={[
            {
              type: 'bar',
              x: profile.columns.map(
                (item) => item.missing_count,
              ),
              y: profile.columns.map(
                (item) => item.name,
              ),
              orientation: 'h',
              marker: { color: '#fbbf24' },
              hovertemplate:
                '%{y}: %{x} missing values<extra></extra>',
            },
          ]}
          layout={{
            margin: {
              l: 130,
              r: 30,
              t: 15,
              b: 45,
            },
            xaxis: {
              title: { text: 'Missing observations' },
              gridcolor: '#223044',
            },
            yaxis: {
              autorange: 'reversed',
              automargin: true,
            },
          }}
        />
      </article>
    </div>
  )
}
