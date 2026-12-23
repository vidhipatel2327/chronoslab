import { reportDate } from '../../utils/reporting'
import type { ForecastReportContext } from '../../types/reporting'
import { ReportActions } from '../reporting/ReportActions'
import {
  ChartLine,
  Download,
  AlertTriangle,
  Activity,
  CheckCircle2,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import type { Data } from 'plotly.js'
import type { ForecastResponse } from '../../types/forecasting'

import { ScientificChart } from '../../components/charts/ScientificChart'
import { modelLabel } from '../../utils/models'

function format(value: number | null | undefined) {
  return value == null || !Number.isFinite(value)
    ? '—'
    : value.toLocaleString(undefined, {
        maximumFractionDigits: 3,
      })
}

export function ForecastResults({
  result,
  reportContext,
}: {
  result: ForecastResponse
  reportContext?: ForecastReportContext | null
}) {
  const forecast = result.forecast
  const metrics = result.experiment?.metrics

  const timestamps = forecast.timestamps.length
    ? forecast.timestamps
    : forecast.predictions.map((_, index) => String(index + 1))

  const history = result.history.values.filter(
    (value): value is number =>
      value !== null && Number.isFinite(value),
  )

  const predictions = forecast.predictions

  const negative = predictions.filter(
    (value) => value < 0,
  ).length

  const invalid = predictions.filter(
    (value) => !Number.isFinite(value),
  ).length

  const minimum = history.length
    ? Math.min(...history)
    : null

  const maximum = history.length
    ? Math.max(...history)
    : null

  const mean = history.length
    ? history.reduce((total, value) => total + value, 0) /
      history.length
    : null

  const forecastMean = predictions.reduce(
    (total, value) => total + value,
    0,
  ) / predictions.length

  const outsideRange =
    minimum !== null && maximum !== null
      ? predictions.filter(
          (value) => value < minimum || value > maximum,
        ).length
      : 0

  const actualByTime = new Map(
    result.actual?.timestamps.map(
      (timestamp, index) => [
        timestamp,
        result.actual?.values[index] ?? null,
      ],
    ) ?? [],
  )

  const residuals = timestamps.map((timestamp, index) => {
    const actual = actualByTime.get(timestamp)

    return actual == null
      ? null
      : actual - predictions[index]
  })

  const traces: Data[] = [
    {
      type: 'scatter',
      mode: 'lines',
      name: 'Historical observations',
      x: result.history.timestamps,
      y: result.history.values,
      line: { color: '#38bdf8', width: 1.5 },
      connectgaps: false,
    },
  ]

  if (forecast.lower_bound && forecast.upper_bound) {
    traces.push(
      {
        type: 'scatter',
        mode: 'lines',
        x: timestamps,
        y: forecast.lower_bound,
        line: { width: 0 },
        showlegend: false,
        hoverinfo: 'skip',
      },
      {
        type: 'scatter',
        mode: 'lines',
        x: timestamps,
        y: forecast.upper_bound,
        line: { width: 0 },
        fill: 'tonexty',
        fillcolor: 'rgba(167,139,250,0.18)',
        name: forecast.confidence_level
          ? `${forecast.confidence_level * 100}% interval`
          : 'Prediction interval',
      },
    )
  }

  traces.push({
    type: 'scatter',
    mode: 'lines+markers',
    name: 'Forecast',
    x: timestamps,
    y: predictions,
    line: {
      color: '#a78bfa',
      width: 2.5,
      dash: 'dash',
    },
    marker: { size: 4 },
  })

  if (result.actual) {
    traces.push({
      type: 'scatter',
      mode: 'lines',
      name: 'Actual holdout',
      x: result.actual.timestamps,
      y: result.actual.values,
      line: { color: '#34d399', width: 2 },
      connectgaps: false,
    })
  }

  function exportCsv() {
    const rows = [
      'timestamp,prediction,actual,lower_bound,upper_bound,residual',
      ...timestamps.map((timestamp, index) =>
        [
          timestamp,
          predictions[index],
          actualByTime.get(timestamp) ?? '',
          forecast.lower_bound?.[index] ?? '',
          forecast.upper_bound?.[index] ?? '',
          residuals[index] ?? '',
        ].join(','),
      ),
    ]

    const blob = new Blob(
      [rows.join('\n')],
      { type: 'text/csv;charset=utf-8' },
    )

    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = `chronoslab-${forecast.model_name}-forecast.csv`
    anchor.click()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="forecast-results">
      <ReportActions
        result={result}
        report={{
          title: 'Forecast Analysis',
          subtitle: [
            reportContext?.datasetName,
            forecast.model_name === 'ridge'
              ? 'Ridge Regression'
              : modelLabel(forecast.model_name),
          ].filter(Boolean).join(' · '),
          chart: {
            timestamps,
            predictions,
            actual: result.actual
              ? timestamps.map(
                  (timestamp) => actualByTime.get(timestamp) ?? null,
                )
              : undefined,
          },
          sections: [
            {
              title: 'Executive summary',
              paragraphs: [
                result.mode === 'holdout'
                  ? 'Historical holdout evaluation against known observations.'
                  : 'Future forecast from the historical dataset endpoint.',
                'Historical accuracy does not guarantee future performance.',
              ],
            },
            {
              title: 'Model and execution',
              metrics: [
                {
                  label: 'Model',
                  value: forecast.model_name === 'ridge'
                    ? 'Ridge Regression'
                    : modelLabel(forecast.model_name),
                },
                {
                  label: 'Analysis mode',
                  value: result.mode === 'holdout'
                    ? 'Historical holdout evaluation'
                    : 'Future forecasting',
                },
                { label: 'Forecast horizon', value: forecast.horizon },
                { label: 'Training observations', value: forecast.training_observations },
                { label: 'Training duration (seconds)', value: forecast.training_seconds },
                { label: 'Interval method', value: forecast.interval_method },
                { label: 'First forecast timestamp', value: reportDate(timestamps[0]) },
                { label: 'Last forecast timestamp', value: reportDate(timestamps.at(-1)) },
              ],
            },
            {
              title: 'Evaluation metrics',
              metrics: Object.entries(metrics ?? {}).map(
                ([label, value]) => ({
                  label: label.toUpperCase(),
                  value: format(value),
                }),
              ),
              paragraphs: [
                metrics
                  ? 'These metrics describe the historical evaluation window.'
                  : 'No historical evaluation metrics are available.',
              ],
            },
            {
              title: 'Dataset provenance',
              paragraphs: reportContext
                ? [
                    'Dataset information and settings captured when the experiment was submitted.',
                  ]
                : [
                    'Submitted dataset information is unavailable.',
                  ],
              metrics: reportContext
                ? [
                    { label: 'Dataset', value: reportContext.datasetName },
                    { label: 'Stored artifact filename', value: reportContext.datasetFilename },
                    { label: 'Dataset ID', value: reportContext.request.dataset_id },
                    { label: 'Stored file SHA-256', value: reportContext.datasetHash },
                    { label: 'Dataset rows', value: reportContext.datasetRows },
                    { label: 'Timestamp column', value: reportContext.request.timestamp_column },
                    { label: 'Target variable', value: reportContext.request.target_column },
                    { label: 'Requested frequency', value: reportContext.request.frequency ?? 'Automatic inference' },
                    { label: 'Submitted at', value: reportDate(reportContext.submittedAt) },
                  ]
                : [],
            },
            {
              title: 'Submitted configuration',
              metrics: reportContext
                ? [
                    { label: 'Experiment name', value: reportContext.request.experiment_name },
                    { label: 'Model family', value: reportContext.request.model.family },
                    { label: 'Requested history limit', value: reportContext.request.history_limit },
                    { label: 'Seasonal period', value: reportContext.request.forecast.seasonal_period },
                    { label: 'Confidence level', value: reportContext.request.forecast.confidence_level },
                    { label: 'Model parameters', value: JSON.stringify(reportContext.request.model.parameters) },
                    { label: 'Registered model version', value: result.registered_model?.version ?? 'Not registered' },
                  ]
                : [],
            },
            {
              title: 'Forecast diagnostics',
              metrics: [
                { label: 'Displayed historical mean', value: format(mean) },
                { label: 'Forecast mean', value: format(forecastMean) },
                { label: 'Negative predictions', value: negative },
                { label: 'Non-finite predictions', value: invalid },
                { label: 'Outside displayed historical range', value: outsideRange },
              ],
            },
          ],
        }}
      />

      <article className="panel batch2-note">
        <div className="eyebrow">RESULT INTERPRETATION</div>
        <h2>Understand your results</h2>

        <p>
          {result.mode === 'holdout'
            ? 'This experiment predicts a reserved historical window so predictions can be compared with known values.'
            : 'These predictions extend beyond the selected historical data. Future accuracy is not yet known.'}
        </p>

        {metrics?.mae != null &&
          Number.isFinite(metrics.mae) && (
            <p>
              On average, predictions differed from actual
              observations by {format(metrics.mae)}
              {' '}target units.
            </p>
          )}

        {metrics?.rmse != null &&
          Number.isFinite(metrics.rmse) && (
            <p>
              RMSE is {format(metrics.rmse)}.
              This metric gives greater weight to larger
              prediction errors.
            </p>
          )}

        {metrics?.smape != null &&
          Number.isFinite(metrics.smape) && (
            <p>
              SMAPE is {format(metrics.smape)}%.
              This describes relative prediction error.
              Lower values generally indicate closer
              agreement with actual observations.
            </p>
          )}

        {metrics?.mase != null &&
          Number.isFinite(metrics.mase) && (
            <p>
              MASE is {format(metrics.mase)}.
              Values below one indicate lower absolute
              error than the training-series naive
              scaling benchmark.
            </p>
          )}

        <p>
          Historical accuracy does not guarantee future
          performance.
        </p>

        <Link to="/backtesting">
          Compare forecasting models in Backtesting Lab
        </Link>
      </article>
      <div className="selected-dataset-header">
        <CheckCircle2 size={22} />
        <div>
          <h2>{modelLabel(forecast.model_name)}</h2>
          <p>
            {result.mode === 'holdout'
              ? 'Historical holdout evaluation'
              : 'Future forecast from the dataset endpoint'}
          </p>
        </div>
      </div>

      {metrics && (
        <section className="metric-grid">
          {['mae', 'rmse', 'smape', 'mase'].map((name) => (
            <article className="metric-card" key={name}>
              <div className="metric-top">
                {name.toUpperCase()}
              </div>
              <div className="metric-value">
                {format(metrics[name])}
              </div>
              <div className="metric-description">
                Holdout evaluation
              </div>
            </article>
          ))}
        </section>
      )}

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Forecast intelligence</h2>
            <p>
              {forecast.horizon} predicted observations
            </p>
          </div>

          <button
            className="secondary-button"
            onClick={exportCsv}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>

        <ScientificChart
          height={430}
          data={traces}
          layout={{
            hovermode: 'x unified',
            xaxis: {
              gridcolor: '#223044',
              automargin: true,
              rangeslider: { visible: true },
            },
            yaxis: {
              title: { text: 'Target value' },
              gridcolor: '#223044',
              automargin: true,
            },
          }}
        />

        {!forecast.lower_bound && (
          <p className="resource-detail">
            Prediction intervals are unavailable for
            this model configuration.
          </p>
        )}
      </article>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Execution intelligence</h2>
              <p>Model training and prediction statistics</p>
            </div>
            <Activity size={20} />
          </div>

          <dl className="detail-grid">
            <dt>Training observations</dt>
            <dd>{forecast.training_observations}</dd>
            <dt>Training duration</dt>
            <dd>{format(forecast.training_seconds)} s</dd>
            <dt>Prediction duration</dt>
            <dd>{format(forecast.prediction_seconds)} s</dd>
            <dt>Forecast horizon</dt>
            <dd>{forecast.horizon}</dd>
            <dt>Interval method</dt>
            <dd>{forecast.interval_method ?? 'Unavailable'}</dd>
            <dt>Registered version</dt>
            <dd>{result.registered_model?.version ?? 'Not registered'}</dd>
          </dl>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Forecast diagnostics</h2>
              <p>Historical range and numerical checks</p>
            </div>
            <AlertTriangle size={20} />
          </div>

          <dl className="detail-grid">
            <dt>Displayed history mean</dt>
            <dd>{format(mean)}</dd>
            <dt>Forecast mean</dt>
            <dd>{format(forecastMean)}</dd>
            <dt>Forecast minimum</dt>
            <dd>{format(Math.min(...predictions))}</dd>
            <dt>Forecast maximum</dt>
            <dd>{format(Math.max(...predictions))}</dd>
            <dt>Outside displayed historical range</dt>
            <dd>{outsideRange}</dd>
            <dt>Negative predictions</dt>
            <dd>{negative}</dd>
            <dt>Non-finite predictions</dt>
            <dd>{invalid}</dd>
          </dl>

          {negative > 0 && (
            <div className="warning-banner">
              Negative predictions detected. Check whether
              negative values are valid for your target variable.
            </div>
          )}

          {outsideRange > 0 && (
            <div className="warning-banner">
              Some predictions extend beyond the displayed
              historical range. Review model extrapolation.
            </div>
          )}

          {invalid > 0 && (
            <div className="error-banner">
              Non-finite forecast values detected.
            </div>
          )}

          <p className="resource-detail">
            These diagnostics are descriptive checks,
            not guarantees of forecast accuracy.
          </p>
        </article>
      </section>

      {result.actual && (
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Residual intelligence</h2>
              <p>Actual minus predicted observations</p>
            </div>
            <ChartLine size={20} />
          </div>

          <ScientificChart
            height={300}
            data={[
              {
                type: 'bar',
                x: timestamps,
                y: residuals,
                marker: {
                  color: residuals.map((value) =>
                    value == null
                      ? '#64748b'
                      : value >= 0
                        ? '#38bdf8'
                        : '#fb7185',
                  ),
                },
                name: 'Residual',
              },
            ]}
            layout={{
              yaxis: {
                title: { text: 'Prediction error' },
                gridcolor: '#223044',
                zeroline: true,
                zerolinecolor: '#93a4ba',
              },
            }}
          />
        </article>
      )}

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Prediction results</h2>
            <p>Individual forecast observations</p>
          </div>
        </div>

        <div className="table-scroll preview-scroll">
          <table className="data-table preview-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Prediction</th>
                <th>Actual</th>
                <th>Lower bound</th>
                <th>Upper bound</th>
                <th>Residual</th>
              </tr>
            </thead>
            <tbody>
              {timestamps.map((timestamp, index) => (
                <tr key={index}>
                  <td className="mono">{timestamp}</td>
                  <td>{format(predictions[index])}</td>
                  <td>{format(actualByTime.get(timestamp))}</td>
                  <td>{format(forecast.lower_bound?.[index])}</td>
                  <td>{format(forecast.upper_bound?.[index])}</td>
                  <td>{format(residuals[index])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  )
}
