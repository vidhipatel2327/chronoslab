import {
  Activity,
  Download,
} from 'lucide-react'

import type {
  RegisteredForecastResponse,
} from '../../types/registry'

import {
  ScientificChart,
} from '../../components/charts/ScientificChart'

import {
  formatMetric,
  formatDuration,
} from '../../utils/experiments'

import {
  exportRegisteredForecast,
} from '../../utils/registry'

import { modelLabel } from '../../utils/models'

export function RegisteredForecastResults({
  result,
}: {
  result: RegisteredForecastResponse
}) {
  const forecast = result.forecast

  const predictions = forecast.predictions

  const average = predictions.length
    ? predictions.reduce(
        (sum, value) => sum + value,
        0,
      ) / predictions.length
    : null

  const minimum = predictions.length
    ? Math.min(...predictions)
    : null

  const maximum = predictions.length
    ? Math.max(...predictions)
    : null

  const timestamps =
    forecast.timestamps.length === predictions.length
      ? forecast.timestamps
      : predictions.map(
          (_, index) => String(index + 1),
        )

  const hasIntervals = Boolean(
    forecast.lower_bound &&
    forecast.upper_bound &&
    forecast.lower_bound.length === predictions.length &&
    forecast.upper_bound.length === predictions.length,
  )

  return (
    <section className="experiment-panel">
      <div className="experiment-panel-heading">
        <div>
          <h2>Registered model forecast</h2>
          <p>
            {modelLabel(forecast.model_name)}
            {' · '}Previously trained model
          </p>
        </div>

        <Activity size={21} />
      </div>

      <div className="experiment-detail-metrics">
        {[
          {
            label: 'Forecast observations',
            value: forecast.horizon,
          },
          {
            label: 'Mean prediction',
            value: formatMetric(average),
          },
          {
            label: 'Minimum prediction',
            value: formatMetric(minimum),
          },
          {
            label: 'Maximum prediction',
            value: formatMetric(maximum),
          },
          {
            label: 'Training observations',
            value: forecast.training_observations,
          },
          {
            label: 'Prediction duration',
            value: formatDuration(
              forecast.prediction_seconds,
            ),
          },
        ].map((item) => (
          <div
            className="experiment-detail-metric"
            key={item.label}
          >
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>

      <div className="experiment-detail-section">
        <h3>Forecast trajectory</h3>

        <ScientificChart
          height={420}
          data={[
            ...(hasIntervals
              ? [
                  {
                    type: 'scatter' as const,
                    mode: 'lines' as const,
                    name: 'Lower bound',
                    x: timestamps,
                    y: forecast.lower_bound!,
                    line: {
                      width: 0,
                    },
                    showlegend: false,
                  },
                  {
                    type: 'scatter' as const,
                    mode: 'lines' as const,
                    name: 'Prediction interval',
                    x: timestamps,
                    y: forecast.upper_bound!,
                    fill: 'tonexty' as const,
                    fillcolor: 'rgba(167,139,250,0.15)',
                    line: {
                      width: 0,
                    },
                  },
                ]
              : []),
            {
              type: 'scatter',
              mode: 'lines+markers',
              name: 'Registered forecast',
              x: timestamps,
              y: predictions,
              line: {
                color: '#a78bfa',
                width: 3,
              },
              marker: {
                size: 5,
              },
            },
          ]}
          layout={{
            hovermode: 'x unified',
            xaxis: {
              title: {
                text: 'Forecast observation',
              },
              gridcolor: '#223044',
            },
            yaxis: {
              title: {
                text: 'Predicted value',
              },
              gridcolor: '#223044',
            },
          }}
        />
      </div>

      <div className="experiment-notice">
        <Activity size={17} />

        <span>
          Predictions were generated from a restored
          model artifact without retraining. Forecast
          timestamps are relative to the saved model's
          training history, not the current date.
        </span>
      </div>

      <div className="experiment-metadata">
        <div className="experiment-metadata-row">
          <span>Prediction intervals</span>

          <strong>
            {hasIntervals
              ? forecast.interval_method ?? 'Available'
              : 'Not provided by this model'}
          </strong>
        </div>

        <div className="experiment-metadata-row">
          <span>Confidence level</span>

          <strong>
            {forecast.confidence_level == null
              ? '—'
              : `${(forecast.confidence_level * 100).toFixed(1)}%`}
          </strong>
        </div>

        <div className="experiment-metadata-row">
          <span>Original training duration</span>

          <strong>
            {formatDuration(forecast.training_seconds)}
          </strong>
        </div>
      </div>

      <div className="experiment-table-scroll registry-forecast-table">
        <table className="experiment-table">
          <thead>
            <tr>
              <th>Observation</th>
              <th>Timestamp</th>
              <th>Prediction</th>
              <th>Lower bound</th>
              <th>Upper bound</th>
            </tr>
          </thead>

          <tbody>
            {predictions.map((value, index) => (
              <tr key={index}>
                <td>{index + 1}</td>
                <td>{forecast.timestamps[index] ?? '—'}</td>
                <td>{formatMetric(value)}</td>
                <td>
                  {formatMetric(
                    forecast.lower_bound?.[index],
                  )}
                </td>
                <td>
                  {formatMetric(
                    forecast.upper_bound?.[index],
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        className="experiment-secondary-button"
        onClick={() =>
          exportRegisteredForecast(result)
        }
      >
        <Download size={16} />
        Export registered forecast
      </button>
    </section>
  )
}
