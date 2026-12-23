import type {
  AnomalyConfig,
  AnomalyMethod,
} from '../../types/anomaly'

import {
  ANOMALY_METHODS,
} from '../../utils/anomaly'

import {
  NumericField,
} from '../../components/ui/ModelConfiguration'

export function AnomalyConfiguration({
  config,
  onChange,
}: {
  config: AnomalyConfig
  onChange: (config: AnomalyConfig) => void
}) {
  function update<K extends keyof AnomalyConfig>(
    key: K,
    value: AnomalyConfig[K],
  ) {
    onChange({
      ...config,
      [key]: value,
    })
  }

  function uses(method: AnomalyMethod) {
    return config.method === method ||
      (
        config.method === 'ensemble' &&
        config.ensemble_methods.includes(method)
      )
  }

  const description = ANOMALY_METHODS.find(
    (item) => item.value === config.method,
  )?.description

  function toggleMethod(method: AnomalyMethod) {
    const methods = config.ensemble_methods.includes(method)
      ? config.ensemble_methods.filter(
          (item) => item !== method,
        )
      : [...config.ensemble_methods, method]

    onChange({
      ...config,
      ensemble_methods: methods,
      minimum_votes: Math.max(
        1,
        Math.min(config.minimum_votes, methods.length),
      ),
    })
  }

  return (
    <div className="model-configuration">
      <label className="field">
        <span>Detection algorithm</span>

        <select
          value={config.method}
          onChange={(event) =>
            update(
              'method',
              event.target.value as AnomalyMethod,
            )
          }
        >
          {ANOMALY_METHODS.map((method) => (
            <option
              key={method.value}
              value={method.value}
            >
              {method.label}
            </option>
          ))}
        </select>
      </label>

      <p className="resource-detail">
        {description}
      </p>

      {config.method === 'ensemble' && (
        <div className="advanced-settings">
          <h3>Ensemble members</h3>

          <div className="ensemble-options">
            {ANOMALY_METHODS.filter(
              (item) => item.value !== 'ensemble',
            ).map((method) => (
              <label
                key={method.value}
                className="checkbox-field"
              >
                <input
                  type="checkbox"
                  checked={config.ensemble_methods.includes(
                    method.value,
                  )}
                  onChange={() =>
                    toggleMethod(method.value)
                  }
                />

                {method.label}
              </label>
            ))}
          </div>

          <NumericField
            label="Minimum votes"
            value={config.minimum_votes}
            min={1}
            max={Math.max(
              1,
              config.ensemble_methods.length,
            )}
            onChange={(value) =>
              update('minimum_votes', value)
            }
          />
        </div>
      )}

      <div className="form-grid">
        {(
          uses('zscore') ||
          uses('modified_zscore') ||
          uses('rolling_zscore')
        ) && (
          <NumericField
            label="Detection threshold"
            value={config.threshold}
            min={0.01}
            step={0.01}
            onChange={(value) =>
              update('threshold', value)
            }
          />
        )}

        {(uses('rolling_zscore') || uses('cusum')) && (
          <NumericField
            label="Rolling window"
            value={config.rolling_window}
            min={3}
            onChange={(value) =>
              update('rolling_window', value)
            }
          />
        )}

        {uses('iqr') && (
          <NumericField
            label="IQR multiplier"
            value={config.iqr_multiplier}
            min={0.01}
            step={0.01}
            onChange={(value) =>
              update('iqr_multiplier', value)
            }
          />
        )}

        {(
          uses('isolation_forest') ||
          uses('local_outlier_factor')
        ) && (
          <NumericField
            label="Contamination"
            value={config.contamination}
            min={0.001}
            max={0.5}
            step={0.001}
            onChange={(value) =>
              update('contamination', value)
            }
          />
        )}

        {uses('isolation_forest') && (
          <>
            <NumericField
              label="Estimators"
              value={config.n_estimators}
              min={1}
              max={1000}
              onChange={(value) =>
                update('n_estimators', value)
              }
            />

            <NumericField
              label="Random seed"
              value={config.random_seed}
              min={0}
              max={4294967295}
              onChange={(value) =>
                update('random_seed', value)
              }
            />
          </>
        )}

        {uses('local_outlier_factor') && (
          <NumericField
            label="Nearest neighbors"
            value={config.n_neighbors}
            min={2}
            onChange={(value) =>
              update('n_neighbors', value)
            }
          />
        )}

        {uses('cusum') && (
          <>
            <NumericField
              label="CUSUM drift"
              value={config.cusum_drift}
              min={0.01}
              step={0.01}
              onChange={(value) =>
                update('cusum_drift', value)
              }
            />

            <NumericField
              label="CUSUM threshold"
              value={config.cusum_threshold}
              min={0.01}
              step={0.01}
              onChange={(value) =>
                update('cusum_threshold', value)
              }
            />
          </>
        )}
      </div>

      <div className="analysis-notice">
        Retrospective analysis evaluates historical
        observations. It is not a live monitoring stream.
      </div>
    </div>
  )
}
