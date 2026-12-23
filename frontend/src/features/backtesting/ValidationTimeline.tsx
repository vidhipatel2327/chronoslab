import type {
  BacktestConfig,
} from '../../types/backtesting'

import {
  estimateFolds,
} from '../../utils/backtesting'

export function ValidationTimeline({
  config,
  observations,
  modelCount,
}: {
  config: BacktestConfig
  observations: number
  modelCount: number
}) {
  const folds = estimateFolds(observations, config)

  const visibleFolds = Math.min(folds, 8)

  const valid =
    folds > 0 &&
    observations > 0 &&
    config.horizon + config.gap <= 1000

  function percentage(value: number) {
    return `${value / Math.max(1, observations) * 100}%`
  }

  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <h2>Chronological validation plan</h2>
          <p>Estimated training and evaluation windows</p>
        </div>
      </div>

      {!valid ? (
        <div className="warning-banner">
          Insufficient observations or invalid horizon
          and gap configuration.
        </div>
      ) : (
        <>
          <div className="validation-summary">
            <div>
              <span>Available folds</span>
              <strong>{folds}</strong>
            </div>

            <div>
              <span>Estimated training runs</span>
              <strong>{folds * modelCount}</strong>
            </div>
          </div>

          <div className="validation-timeline">
            {Array.from(
              { length: visibleFolds },
              (_, index) => {
                const trainEnd =
                  config.initial_train_size +
                  index * config.step_size

                const trainStart =
                  config.mode === 'sliding'
                    ? trainEnd - config.initial_train_size
                    : 0

                const testStart = trainEnd + config.gap

                return (
                  <div
                    className="validation-row"
                    key={index}
                  >
                    <span>Fold {index + 1}</span>

                    <div className="validation-track">
                      <div
                        className="validation-training"
                        style={{
                          left: percentage(trainStart),
                          width: percentage(
                            trainEnd - trainStart,
                          ),
                        }}
                        title={
                          `Training: ${trainStart}–${trainEnd}`
                        }
                      />

                      {config.gap > 0 && (
                        <div
                          className="validation-gap"
                          style={{
                            left: percentage(trainEnd),
                            width: percentage(config.gap),
                          }}
                        />
                      )}

                      <div
                        className="validation-testing"
                        style={{
                          left: percentage(testStart),
                          width: percentage(config.horizon),
                        }}
                        title={
                          `Evaluation: ${testStart}–` +
                          `${testStart + config.horizon}`
                        }
                      />
                    </div>
                  </div>
                )
              },
            )}
          </div>

          <div className="validation-legend">
            <span>
              <i className="training-swatch" />
              Training
            </span>

            <span>
              <i className="testing-swatch" />
              Evaluation
            </span>

            {config.gap > 0 && (
              <span>
                <i className="gap-swatch" />
                Gap
              </span>
            )}
          </div>

          <p className="resource-detail">
            Showing {visibleFolds} of {folds} estimated
            validation windows. Actual boundaries depend
            on backend preprocessing.
          </p>

          {config.step_size < config.horizon && (
            <div className="warning-banner">
              Evaluation windows overlap. Pooled metrics
              may include repeated timestamps.
            </div>
          )}
        </>
      )}
    </article>
  )
}
