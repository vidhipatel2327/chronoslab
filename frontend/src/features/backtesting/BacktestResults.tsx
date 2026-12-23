import { ReportActions } from '../reporting/ReportActions'
import { useState } from 'react'

import {
  Download,
  Trophy,
  Activity,
  ChartColumn,
  AlertTriangle,
} from 'lucide-react'

import {
  ScientificChart,
} from '../../components/charts/ScientificChart'

import {
  EVALUATION_METRICS,
  formatMetric,
} from '../../utils/backtesting'

import type {
  BacktestResponse,
  EvaluationMetric,
} from '../../types/backtesting'

import type { Data } from 'plotly.js'

const colors = [
  '#38bdf8',
  '#a78bfa',
  '#34d399',
  '#fb923c',
  '#fb7185',
  '#fbbf24',
  '#818cf8',
]

function downloadCsv(
  filename: string,
  rows: unknown[][],
) {
  const csv = rows.map(
    (row) => row.map(
      (value) =>
        '"' + String(value ?? '')
          .replaceAll('"', '""') + '"',
    ).join(','),
  ).join('\n')

  const url = URL.createObjectURL(
    new Blob(
      [csv],
      { type: 'text/csv;charset=utf-8' },
    ),
  )

  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function BacktestResults({
  result,
}: {
  result: BacktestResponse
}) {
  const names = Object.keys(result.results)
  const best = result.leaderboard[0]

  const [metric, setMetric] =
    useState<EvaluationMetric>('rmse')

  const [aggregation, setAggregation] =
    useState<'pooled' | 'mean'>('pooled')

  const [selectedModel, setSelectedModel] =
    useState(best?.model ?? names[0])

  const [foldIndex, setFoldIndex] = useState(0)

  const selected = result.results[selectedModel]
  const fold = selected?.folds[foldIndex]

  const ranked = names.map((name) => ({
    name,
    value: aggregation === 'pooled'
      ? result.results[name].pooled_metrics[metric]
      : result.results[name].mean_metrics[metric],
  })).filter(
    (entry) =>
      entry.value != null &&
      Number.isFinite(entry.value),
  ).sort(
    (a, b) => Number(a.value) - Number(b.value),
  )

  const foldTraces: Data[] = names.map(
    (name, index) => ({
      type: 'scatter',
      mode: 'lines+markers',
      name,
      x: result.results[name].folds.map(
        (item) => item.fold,
      ),
      y: result.results[name].folds.map(
        (item) => item.metrics[metric],
      ),
      line: {
        color: colors[index % colors.length],
        width: 2,
      },
      marker: { size: 6 },
      connectgaps: false,
    }),
  )

  const horizonTraces: Data[] = names.map(
    (name, index) => ({
      type: 'scatter',
      mode: 'lines',
      name,
      x: result.results[name].horizon_metrics.map(
        (item) => item.horizon,
      ),
      y: result.results[name].horizon_metrics.map(
        (item) => item.rmse,
      ),
      line: {
        color: colors[index % colors.length],
        width: 2,
      },
    }),
  )

  const predictionTraces: Data[] = []

  if (fold) {
    if (fold.lower_bound && fold.upper_bound) {
      predictionTraces.push(
        {
          type: 'scatter',
          mode: 'lines',
          x: fold.timestamps,
          y: fold.lower_bound,
          line: { width: 0 },
          showlegend: false,
          hoverinfo: 'skip',
        },
        {
          type: 'scatter',
          mode: 'lines',
          name: 'Prediction interval',
          x: fold.timestamps,
          y: fold.upper_bound,
          line: { width: 0 },
          fill: 'tonexty',
          fillcolor: 'rgba(167,139,250,0.18)',
        },
      )
    }

    predictionTraces.push(
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Actual',
        x: fold.timestamps,
        y: fold.actual,
        line: {
          color: '#34d399',
          width: 2,
        },
      },
      {
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Predicted',
        x: fold.timestamps,
        y: fold.predicted,
        line: {
          color: '#a78bfa',
          width: 2,
          dash: 'dash',
        },
        marker: { size: 4 },
      },
    )
  }

  function exportLeaderboard() {
    downloadCsv(
      'chronoslab-backtest-leaderboard.csv',
      [
        [
          'rank',
          'model',
          'pooled_rmse',
          'pooled_mae',
          'pooled_smape',
          'mean_fold_rmse',
          'rmse_stability',
          'skill_score',
          'folds',
          'predictions',
          'training_seconds',
          'prediction_seconds',
        ],
        ...result.leaderboard.map((item) => [
          item.rank,
          item.model,
          item.rmse,
          item.mae,
          item.smape,
          item.mean_fold_rmse,
          item.rmse_stability,
          item.skill_score,
          item.folds,
          item.predictions,
          item.training_seconds,
          item.prediction_seconds,
        ]),
      ],
    )
  }

  function exportPredictions() {
    downloadCsv(
      'chronoslab-backtest-predictions.csv',
      [
        [
          'model',
          'fold',
          'timestamp',
          'actual',
          'prediction',
          'lower_bound',
          'upper_bound',
          'residual',
        ],
        ...names.flatMap((name) =>
          result.results[name].folds.flatMap((item) =>
            item.timestamps.map((timestamp, index) => [
              name,
              item.fold,
              timestamp,
              item.actual[index],
              item.predicted[index],
              item.lower_bound?.[index],
              item.upper_bound?.[index],
              item.actual[index] == null
                ? null
                : Number(item.actual[index]) -
                  item.predicted[index],
            ]),
          ),
        ),
      ],
    )
  }

  return (
    <div className="backtest-results">
      <ReportActions
        result={result}
        report={{
          title: 'Historical Model Comparison',
          subtitle: 'Chronological forecasting validation',
          sections: [
            {
              title: 'Executive summary',
              paragraphs: [
                best
                  ? `${best.model} achieved the best reported ranking with pooled RMSE ${formatMetric(best.rmse)}.`
                  : 'No ranked model is available.',
                'Historical rankings do not guarantee future performance.',
              ],
            },
            {
              title: 'Execution summary',
              metrics: [
                { label: 'Successful models', value: result.successful_models },
                { label: 'Failed models', value: Object.keys(result.failed_models).length },
              ],
            },
            {
              title: 'Model leaderboard',
              metrics: result.leaderboard.map((model) => ({
                label: model.model,
                value: `RMSE: ${formatMetric(model.rmse)} | Folds: ${model.folds}`,
              })),
            },
          ],
        }}
      />

      <article className="panel batch2-note">
        <div className="eyebrow">RESULT INTERPRETATION</div>
        <h2>Understand your results</h2>

        <p>
          {best
            ? `${best.model} achieved the best reported ranking with a pooled RMSE of ${formatMetric(best.rmse)} across ${best.folds} validation folds.`
            : 'No ranked model is available for this comparison.'}
        </p>

        <p>
          {result.successful_models} model(s) completed
          successfully, and{' '}
          {Object.keys(result.failed_models).length} failed.
          Lower RMSE indicates smaller prediction errors
          across comparable evaluation observations.
        </p>

        <p>
          Review individual validation folds, failed models
          and baseline performance before selecting a
          forecasting algorithm.
        </p>

        <p>
          Historical rankings do not guarantee future
          forecasting performance.
        </p>
      </article>
      <section className="metric-grid">
        {[
          {
            label: 'Best model',
            value: best?.model ?? 'Unavailable',
            detail: 'Lowest pooled RMSE',
          },
          {
            label: 'Best pooled RMSE',
            value: formatMetric(best?.rmse),
            detail: 'Combined evaluation predictions',
          },
          {
            label: 'Successful models',
            value: String(result.successful_models),
            detail:
              `${Object.keys(result.failed_models).length} failed`,
          },
          {
            label: 'Total execution time',
            value: `${result.total_seconds.toFixed(3)}s`,
            detail: 'Backend comparison duration',
          },
        ].map((item) => (
          <article
            className="metric-card"
            key={item.label}
          >
            <div className="metric-top">{item.label}</div>

            <div className="metric-value">
              {item.value}
            </div>

            <div className="metric-description">
              {item.detail}
            </div>
          </article>
        ))}
      </section>

      {Object.keys(result.failed_models).length > 0 && (
        <article className="panel">
          <div className="panel-heading">
            <h2>Model evaluation failures</h2>
            <AlertTriangle size={20} />
          </div>

          {Object.entries(result.failed_models).map(
            ([name, error]) => (
              <div className="error-banner" key={name}>
                <strong>{name}: </strong>
                {error}
              </div>
            ),
          )}
        </article>
      )}

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Model performance leaderboard</h2>
            <p>Ranked by pooled RMSE</p>
          </div>

          <Trophy size={20} />
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Model</th>
                <th>RMSE</th>
                <th>MAE</th>
                <th>SMAPE</th>
                <th>Skill</th>
                <th>Folds</th>
              </tr>
            </thead>

            <tbody>
              {result.leaderboard.map((item) => (
                <tr key={item.model}>
                  <td>{item.rank}</td>

                  <td>
                    {item.rank === 1 && '★ '}
                    {item.model}
                  </td>

                  <td>{formatMetric(item.rmse)}</td>
                  <td>{formatMetric(item.mae)}</td>
                  <td>{formatMetric(item.smape)}</td>

                  <td>
                    {item.skill_score == null
                      ? '—'
                      : `${(item.skill_score * 100).toFixed(2)}%`}
                  </td>

                  <td>{item.folds}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="resource-detail">
          Baseline: {result.baseline ?? 'None selected'}.
          Positive skill indicates lower RMSE than the
          baseline.
        </p>

        <button
          className="secondary-button"
          onClick={exportLeaderboard}
        >
          <Download size={16} />
          Export leaderboard
        </button>
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Comparative performance</h2>
            <p>Explore model accuracy metrics</p>
          </div>

          <ChartColumn size={20} />
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Evaluation metric</span>

            <select
              value={metric}
              onChange={(event) =>
                setMetric(
                  event.target.value as EvaluationMetric,
                )
              }
            >
              {EVALUATION_METRICS.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Aggregation</span>

            <select
              value={aggregation}
              onChange={(event) =>
                setAggregation(
                  event.target.value as 'pooled' | 'mean',
                )
              }
            >
              <option value="pooled">Pooled metrics</option>
              <option value="mean">Mean fold metrics</option>
            </select>
          </label>
        </div>

        {ranked.length ? (
          <ScientificChart
            height={320}
            data={[
              {
                type: 'bar',
                orientation: 'h',
                x: ranked.map((item) => item.value),
                y: ranked.map((item) => item.name),
                marker: {
                  color: ranked.map(
                    (_, index) =>
                      index === 0 ? '#34d399' : '#38bdf8',
                  ),
                },
              },
            ]}
            layout={{
              margin: {
                l: 150,
                r: 30,
                t: 20,
                b: 45,
              },
              xaxis: {
                title: { text: metric.toUpperCase() },
                gridcolor: '#223044',
              },
              yaxis: {
                autorange: 'reversed',
                automargin: true,
              },
            }}
          />
        ) : (
          <p className="empty-state">
            This metric is unavailable for the selected
            aggregation. Try mean fold metrics.
          </p>
        )}
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Fold performance intelligence</h2>
            <p>Model consistency across historical windows</p>
          </div>

          <Activity size={20} />
        </div>

        <ScientificChart
          height={340}
          data={foldTraces}
          layout={{
            xaxis: {
              title: { text: 'Validation fold' },
              dtick: 1,
              gridcolor: '#223044',
            },
            yaxis: {
              title: { text: metric.toUpperCase() },
              gridcolor: '#223044',
            },
          }}
        />
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Forecast horizon intelligence</h2>
            <p>RMSE at each prediction step</p>
          </div>
        </div>

        <ScientificChart
          height={340}
          data={horizonTraces}
          layout={{
            xaxis: {
              title: { text: 'Forecast step' },
              gridcolor: '#223044',
            },
            yaxis: {
              title: { text: 'RMSE' },
              gridcolor: '#223044',
            },
          }}
        />
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Historical prediction investigation</h2>
            <p>Inspect individual model validation folds</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Forecasting model</span>

            <select
              value={selectedModel}
              onChange={(event) => {
                setSelectedModel(event.target.value)
                setFoldIndex(0)
              }}
            >
              {names.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Validation fold</span>

            <select
              value={foldIndex}
              onChange={(event) =>
                setFoldIndex(Number(event.target.value))
              }
            >
              {selected?.folds.map((item, index) => (
                <option key={item.fold} value={index}>
                  Fold {item.fold}
                </option>
              ))}
            </select>
          </label>
        </div>

        {fold && (
          <>
            <ScientificChart
              key={`${selectedModel}-${foldIndex}`}
              height={370}
              data={predictionTraces}
              layout={{
                xaxis: {
                  type: 'date',
                  gridcolor: '#223044',
                },
                yaxis: {
                  title: { text: 'Target value' },
                  gridcolor: '#223044',
                },
              }}
            />

            <dl className="detail-grid">
              <dt>Training observations</dt>
              <dd>{fold.training_observations}</dd>

              <dt>Evaluated observations</dt>
              <dd>{fold.evaluated_observations}</dd>

              <dt>Training range</dt>
              <dd>
                [{fold.train_start}, {fold.train_end})
              </dd>

              <dt>Evaluation range</dt>
              <dd>
                [{fold.test_start}, {fold.test_end})
              </dd>

              {Object.entries(fold.metrics).map(
                ([name, value]) => (
                  <div
                    className="backtest-detail-pair"
                    key={name}
                  >
                    <dt>{name.toUpperCase()}</dt>
                    <dd>{formatMetric(value)}</dd>
                  </div>
                ),
              )}
            </dl>

            {Object.keys(fold.interval_metrics).length > 0 && (
              <>
                <h3>Prediction interval diagnostics</h3>

                <dl className="detail-grid">
                  {Object.entries(
                    fold.interval_metrics,
                  ).map(([name, value]) => (
                    <div
                      className="backtest-detail-pair"
                      key={name}
                    >
                      <dt>{name.replaceAll('_', ' ')}</dt>
                      <dd>{formatMetric(value)}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </>
        )}

        <button
          className="secondary-button"
          onClick={exportPredictions}
        >
          <Download size={16} />
          Export all fold predictions
        </button>
      </article>
    </div>
  )
}
