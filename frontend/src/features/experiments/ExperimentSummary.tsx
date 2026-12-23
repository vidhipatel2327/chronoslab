import {
  Activity,
  CheckCircle2,
  FlaskConical,
  Layers3,
} from 'lucide-react'

import type {
  ExperimentRecord,
} from '../../types/experiments'

import {
  formatMetric,
  summarizeExperiments,
} from '../../utils/experiments'

export function ExperimentSummary({
  records,
}: {
  records: ExperimentRecord[]
}) {
  const summary = summarizeExperiments(records)

  const cards = [
    {
      label: 'Recorded experiments',
      value: summary.total.toLocaleString(),
      description: 'Retrieved persistent records',
      icon: FlaskConical,
    },
    {
      label: 'Completed experiments',
      value: summary.completed.toLocaleString(),
      description: `${summary.failed} failed experiments`,
      icon: CheckCircle2,
    },
    {
      label: 'Unique algorithms',
      value: summary.models.toLocaleString(),
      description: 'Recorded forecasting engines',
      icon: Layers3,
    },
    {
      label: 'Lowest recorded RMSE',
      value: formatMetric(summary.lowestRecordedRmse),
      description: 'Across retrieved records; not a ranking',
      icon: Activity,
    },
  ]

  return (
    <div className="experiment-summary-grid">
      {cards.map((card) => {
        const Icon = card.icon

        return (
          <section
            className="experiment-summary-card"
            key={card.label}
          >
            <div className="experiment-summary-heading">
              <span>{card.label}</span>
              <Icon size={20} />
            </div>

            <strong>{card.value}</strong>

            <small>{card.description}</small>
          </section>
        )
      })}
    </div>
  )
}
