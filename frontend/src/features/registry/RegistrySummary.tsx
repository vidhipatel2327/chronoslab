import {
  Database,
  Layers3,
  HardDrive,
  CheckCircle2,
} from 'lucide-react'

import type {
  RegisteredModel,
} from '../../types/registry'

import {
  formatArtifactSize,
  summarizeRegistry,
} from '../../utils/registry'

export function RegistrySummary({
  records,
}: {
  records: RegisteredModel[]
}) {
  const summary = summarizeRegistry(records)

  const cards = [
    {
      label: 'Registered versions',
      value: summary.versions,
      description: 'Persistent trained model artifacts',
      icon: Database,
    },
    {
      label: 'Unique model names',
      value: summary.uniqueNames,
      description: `${summary.algorithms} forecasting algorithms`,
      icon: Layers3,
    },
    {
      label: 'Active versions',
      value: summary.active,
      description: `${summary.archived} archived versions`,
      icon: CheckCircle2,
    },
    {
      label: 'Artifact storage',
      value: formatArtifactSize(summary.artifactBytes),
      description: 'Recorded total artifact size',
      icon: HardDrive,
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
