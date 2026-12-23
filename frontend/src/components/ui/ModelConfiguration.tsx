import { FieldHelp } from '../../features/help/FieldHelp'
import type {
  ModelFamily,
  ModelSelection,
} from '../../types/forecasting'

import { MODEL_FAMILIES, modelLabel } from '../../utils/models'

interface NumericFieldProps {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
}

export function NumericField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: NumericFieldProps) {
  return (
    <div className="help-field-wrapper">
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        required
        value={Number.isFinite(value) ? value : ''}
        min={min}
        max={max}
        step={step}
        onChange={(event) =>
          onChange(event.target.valueAsNumber)
        }
      />
    </label>
    <FieldHelp term={label} />
    </div>
  )
}

export function ModelConfiguration({
  selection,
  onChange,
  allowedFamilies = [
    'statistical',
    'machine_learning',
    'deep_learning',
  ],
}: {
  selection: ModelSelection
  onChange: (selection: ModelSelection) => void
  allowedFamilies?: ModelFamily[]
}) {
  const family = selection.family
  const parameters = selection.parameters
  const model = String(parameters.model)

  function update(name: string, value: unknown) {
    onChange({
      ...selection,
      parameters: {
        ...parameters,
        [name]: value,
      },
    })
  }

  function numeric(
    name: string,
    label: string,
    fallback: number,
    min: number,
    max?: number,
    step = 1,
  ) {
    return (
      <NumericField
        label={label}
        value={Number(parameters[name] ?? fallback)}
        min={min}
        max={max}
        step={step}
        onChange={(value) => update(name, value)}
      />
    )
  }

  const featureConfig =
    (parameters.feature_config ?? {}) as Record<string, unknown>

  const preprocessing =
    (parameters.preprocessing ?? {}) as Record<string, unknown>

  const encoding = featureConfig.calendar_features === true
    ? 'original'
    : featureConfig.cyclical_encoding === false
      ? 'historical'
      : 'cyclical'

  return (
    <div className="model-configuration">
      <div className="form-grid">
        <label className="field">
          <span>Model family</span>
          <select
            value={family}
            onChange={(event) => {
              const next = event.target.value as ModelFamily

              onChange({
                family: next,
                parameters: next === 'machine_learning'
                  ? {
                      model: 'ridge',
                      alpha: 10,
                      feature_config: {
                        calendar_features: false,
                        cyclical_encoding: true,
                      },
                    }
                  : {
                      model: MODEL_FAMILIES[next][0],
                    },
              })
            }}
          >
            {allowedFamilies.includes('statistical') && (
              <option value="statistical">Statistical</option>
            )}
            {allowedFamilies.includes('machine_learning') && (
              <option value="machine_learning">Machine learning</option>
            )}
            {allowedFamilies.includes('deep_learning') && (
              <option value="deep_learning">Deep learning</option>
            )}
          </select>
        </label>

        <label className="field">
          <span>Algorithm</span>
          <select
            value={model}
            onChange={(event) =>
              update('model', event.target.value)
            }
          >
            {MODEL_FAMILIES[family].map((name) => (
              <option key={name} value={name}>
                {modelLabel(name)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {family === 'statistical' && (
        <div className="form-grid">
          {['holt', 'holt_winters'].includes(model) && (
            <>
              <label className="field">
                <span>Trend</span>
                <select
                  value={String(parameters.trend ?? 'add')}
                  onChange={(event) =>
                    update('trend', event.target.value)
                  }
                >
                  <option value="add">Additive</option>
                  <option value="mul">Multiplicative</option>
                </select>
              </label>

              {model === 'holt_winters' && (
                <label className="field">
                  <span>Seasonality</span>
                  <select
                    value={String(parameters.seasonal ?? 'add')}
                    onChange={(event) =>
                      update('seasonal', event.target.value)
                    }
                  >
                    <option value="add">Additive</option>
                    <option value="mul">Multiplicative</option>
                  </select>
                </label>
              )}

              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={Boolean(parameters.damped_trend)}
                  onChange={(event) =>
                    update('damped_trend', event.target.checked)
                  }
                />
                Damped trend
              </label>
            </>
          )}

          {['arima', 'sarima'].includes(model) && (
            <>
              {['p', 'd', 'q'].map((name, index) => (
                <NumericField
                  key={name}
                  label={`ARIMA order (${name})`}
                  min={0}
                  max={10}
                  value={
                    ((parameters.order ?? [1, 1, 1]) as number[])[index]
                  }
                  onChange={(value) => {
                    const order = [
                      ...((parameters.order ?? [1, 1, 1]) as number[]),
                    ]
                    order[index] = value
                    update('order', order)
                  }}
                />
              ))}

              {model === 'sarima' &&
                ['P', 'D', 'Q', 's'].map((name, index) => (
                  <NumericField
                    key={name}
                    label={`Seasonal order (${name})`}
                    min={index === 3 ? 2 : 0}
                    max={index === 3 ? 168 : 5}
                    value={
                      ((parameters.seasonal_order ??
                        [1, 0, 1, 24]) as number[])[index]
                    }
                    onChange={(value) => {
                      const order = [
                        ...((parameters.seasonal_order ??
                          [1, 0, 1, 24]) as number[]),
                      ]
                      order[index] = value
                      update('seasonal_order', order)
                    }}
                  />
                ))}
            </>
          )}
        </div>
      )}

      {family === 'machine_learning' && (
        <>
          <div className="form-grid">
            {model === 'ridge' &&
              numeric('alpha', 'Regularization alpha', 10, 0, undefined, 0.01)}

            {!['ridge', 'linear_regression'].includes(model) && (
              <>
                {numeric('n_estimators', 'Estimators', 100, 1, 2000)}
                {numeric('max_depth', 'Maximum depth', 6, 1, 30)}
              </>
            )}

            {['gradient_boosting', 'hist_gradient_boosting', 'xgboost']
              .includes(model) &&
              numeric('learning_rate', 'Learning rate', 0.05, 0.0001, 1, 0.0001)}

            {['random_forest', 'extra_trees', 'gradient_boosting']
              .includes(model) &&
              numeric('min_samples_leaf', 'Minimum leaf samples', 2, 1)}

            {['random_forest', 'extra_trees', 'xgboost']
              .includes(model) &&
              numeric('n_jobs', 'Parallel workers', 2, 1, 16)}
          </div>

          <details className="advanced-settings" open>
            <summary>Feature engineering and preprocessing</summary>

            <div className="form-grid">
              <label className="field">
                <span>Calendar encoding</span>
                <select
                  value={encoding}
                  onChange={(event) =>
                    update('feature_config', {
                      ...featureConfig,
                      calendar_features:
                        event.target.value === 'original',
                      cyclical_encoding:
                        event.target.value !== 'historical',
                    })
                  }
                >
                  <option value="cyclical">Cyclical only</option>
                  <option value="original">Raw + cyclical</option>
                  <option value="historical">Historical only</option>
                </select>
              </label>

              <label className="field">
                <span>Feature scaling</span>
                <select
                  value={String(preprocessing.scaling ?? 'standard')}
                  onChange={(event) =>
                    update('preprocessing', {
                      ...preprocessing,
                      scaling: event.target.value,
                    })
                  }
                >
                  <option value="standard">Standard</option>
                  <option value="robust">Robust</option>
                  <option value="minmax">Min-max</option>
                  <option value="none">None</option>
                </select>
              </label>

              <label className="field">
                <span>Missing-value strategy</span>
                <select
                  value={String(
                    preprocessing.missing_strategy ?? 'forward_fill',
                  )}
                  onChange={(event) =>
                    update('preprocessing', {
                      ...preprocessing,
                      missing_strategy: event.target.value,
                    })
                  }
                >
                  <option value="forward_fill">Forward fill</option>
                  <option value="median">Median</option>
                  <option value="mean">Mean</option>
                  <option value="zero">Zero</option>
                </select>
              </label>

              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={Boolean(preprocessing.clip_outliers)}
                  onChange={(event) =>
                    update('preprocessing', {
                      ...preprocessing,
                      clip_outliers: event.target.checked,
                    })
                  }
                />
                Clip feature outliers
              </label>
            </div>

            {encoding === 'original' &&
              ['ridge', 'linear_regression'].includes(model) && (
                <div className="warning-banner">
                  Raw calendar features may cause unstable
                  extrapolation across calendar boundaries.
                </div>
              )}
          </details>
        </>
      )}

      {family === 'deep_learning' && (
        <div className="form-grid">
          {numeric('lookback', 'Lookback window', 48, 2, 1000)}
          {numeric('hidden_size', 'Hidden size', 64, 4, 512)}
          {numeric('num_layers', 'Network layers', 2, 1, 5)}
          {numeric('dropout', 'Dropout', 0.1, 0, 0.99, 0.01)}
          {numeric('epochs', 'Maximum epochs', 50, 1, 500)}
          {numeric('batch_size', 'Batch size', 32, 1, 1024)}
          {numeric('learning_rate', 'Learning rate', 0.001, 0.000001, 1, 0.000001)}
          {numeric('patience', 'Early stopping patience', 8, 1)}

          <label className="field">
            <span>Compute device</span>
            <select
              value={String(parameters.device ?? 'auto')}
              onChange={(event) =>
                update('device', event.target.value)
              }
            >
              <option value="auto">Automatic selection</option>
              <option value="cpu">CPU</option>
              <option value="mps">Apple MPS</option>
              <option value="cuda">NVIDIA CUDA</option>
            </select>
          </label>
        </div>
      )}
    </div>
  )
}
