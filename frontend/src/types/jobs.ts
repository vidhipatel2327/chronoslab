export type JobStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'

export interface Job<T = unknown> {
  id: string
  name: string
  status: JobStatus
  progress: number
  message: string
  created_at: string
  started_at: string | null
  finished_at: string | null
  result: T | null
  error: string | null
}

export type JobSummary = Omit<Job, 'result'>
