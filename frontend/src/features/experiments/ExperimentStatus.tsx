import {
  CheckCircle2,
  Circle,
  Clock3,
  LoaderCircle,
  XCircle,
} from 'lucide-react'

import type {
  ExperimentStatus as Status,
} from '../../types/experiments'

export function ExperimentStatus({
  status,
}: {
  status: Status
}) {
  const icons = {
    completed: CheckCircle2,
    running: LoaderCircle,
    pending: Clock3,
    failed: XCircle,
    cancelled: Circle,
  }

  const Icon = icons[status]

  return (
    <span
      className={`experiment-status experiment-status-${status}`}
    >
      <Icon size={13} />

      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}
