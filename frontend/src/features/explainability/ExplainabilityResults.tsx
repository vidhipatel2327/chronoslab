import {
  BrainCircuit,
  ShieldCheck,
  Download,
  Info,
} from 'lucide-react'

import {
  GlobalImportance,
} from './GlobalImportance'

import {
  LocalExplanation,
} from './LocalExplanation'

import {
  PermutationImportance,
} from './PermutationImportance'

import {
  ContributionDistribution,
} from './ContributionDistribution'

import {
  formatExplanationValue,
  exportExplanationCsv,
} from '../../utils/explainability'

import {
  modelLabel,
} from '../../utils/models'

import type {
  ExplainabilityResponse,
} from '../../types/explainability'

export function ExplainabilityResults({
  result,
}: {
  result: ExplainabilityResponse
}) {
  const shap = result.shap

  const strongest = [...shap.global_importance]
    .sort(
      (a, b) =>
        b.mean_absolute_shap -
        a.mean_absolute_shap,
    )[0]

  const reconstructionValid =
    Number.isFinite(
      shap.maximum_reconstruction_error,
    ) &&
    Math.abs(
      shap.maximum_reconstruction_error,
    ) <= 1e-6

  function exportAllExplanations() {
    exportExplanationCsv(
      'chronoslab-all-shap-explanations.csv',
      [
        [
          'observation',
          'model',
          'feature',
          'preprocessed_value',
          'contribution',
          'base_value',
          'prediction',
          'reconstruction_error',
        ],
        ...shap.local_explanations.flatMap(
          (item, index) =>
            item.contributions.map(
              (feature) => [
                index + 1,
                result.model,
                feature.feature,
                feature.value,
                feature.contribution,
                item.base_value,
                item.prediction,
                item.reconstruction_error,
              ],
            ),
        ),
      ],
    )
  }

  return (
    <div className="explainability-results">
      <div className="selected-dataset-header">
        <BrainCircuit size={24} />

        <div>
          <h2>{modelLabel(result.model)}</h2>
          <p>{shap.method} explanation engine</p>
        </div>
      </div>

      <section className="metric-grid">
        {[
          {
            label: 'Explained features',
            value: shap.feature_count,
            detail: 'Preprocessed model inputs',
          },
          {
            label: 'Explained observations',
            value: shap.samples,
            detail: 'Individual SHAP explanations',
          },
          {
            label: 'Background observations',
            value: shap.background_samples,
            detail: 'Reference feature distribution',
          },
          {
            label: 'Reconstruction error',
            value: formatExplanationValue(
              shap.maximum_reconstruction_error,
            ),
            detail: 'Maximum explanation error',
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
            <h2>Explanation integrity</h2>
            <p>
              Numerical consistency and analysis scope
            </p>
          </div>

          <ShieldCheck size={20} />
        </div>

        <dl className="detail-grid">
          <dt>Forecasting model</dt>
          <dd>{modelLabel(result.model)}</dd>

          <dt>Explanation method</dt>
          <dd>{shap.method}</dd>

          <dt>Feature space</dt>
          <dd>{shap.feature_space}</dd>

          <dt>Analysis scope</dt>
          <dd>
            {result.scope.replaceAll('_', ' ')}
          </dd>

          <dt>Most influential feature</dt>
          <dd>{strongest?.feature ?? 'Unavailable'}</dd>

          <dt>Maximum reconstruction error</dt>
          <dd>
            {formatExplanationValue(
              shap.maximum_reconstruction_error,
            )}
          </dd>

          <dt>Numerical reconstruction</dt>
          <dd
            style={{
              color: reconstructionValid
                ? '#34d399'
                : '#fb7185',
            }}
          >
            {reconstructionValid
              ? 'Within tolerance'
              : 'Review required'}
          </dd>
        </dl>

        <div className="analysis-notice">
          <Info size={16} />

          <p>
            These explanations describe historical
            in-sample model behavior. They do not
            establish out-of-sample accuracy or
            causal relationships.
          </p>
        </div>

        <p className="resource-detail">
          {result.interpretation}
        </p>
      </article>

      <GlobalImportance result={shap} />

      <LocalExplanation result={shap} />

      <ContributionDistribution result={shap} />

      {result.permutation && (
        <PermutationImportance
          result={result.permutation}
        />
      )}

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Explanation artifacts</h2>
            <p>
              Export complete model interpretation data
            </p>
          </div>

          <Download size={20} />
        </div>

        <p className="resource-detail">
          Export all feature contributions for all
          explained observations, including base
          predictions and reconstruction errors.
        </p>

        <button
          type="button"
          className="secondary-button"
          onClick={exportAllExplanations}
        >
          <Download size={16} />
          Export all SHAP explanations
        </button>
      </article>
    </div>
  )
}
