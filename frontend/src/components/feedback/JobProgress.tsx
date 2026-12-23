import {
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  Clock3,
} from 'lucide-react'

import type { Job } from '../../types/jobs'

export function JobProgress({
  job,
}: {
  job: Job
}) {
  const completed = job.status === 'completed'
  const failed = job.status === 'failed'

  const Icon = completed
    ? CheckCircle2
    : failed
      ? AlertCircle
      : job.status === 'pending'
        ? Clock3
        : LoaderCircle

  return (
    <article className="panel job-progress-panel">
      <div className="panel-heading">
        <div>
          <h2>{job.name}</h2>
          <p role="status">{job.message}</p>
        </div>

        <Icon
          size={23}
          className={
            job.status === 'running'
              ? 'spinner'
              : ''
          }
        />
      </div>

      <div className="resource-label">
        <span className={`job-status ${job.status}`}>
          {job.status}
        </span>

        <strong>{job.progress}%</strong>
      </div>

      <div
        className="meter-track"
        role="progressbar"
        aria-label={job.name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={job.progress}
      >
        <div
          className="meter-fill"
          style={{
            width: `${job.progress}%`,
            background: failed
              ? 'var(--danger)'
              : completed
                ? 'var(--success)'
                : undefined,
          }}
        />
      </div>

      {job.error && (
        <div
          className="error-banner"
          role="alert"
          style={{ marginTop: 16 }}
        >
          <AlertCircle size={18} />
          {job.error}
        </div>
      )}

      <p className="resource-detail">
        Job ID: {job.id}
      </p>
    </article>
  )
}
