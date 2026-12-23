import { api } from './client'
import type { Job, JobSummary } from '../types/jobs'

export const jobsApi = {
  async get<T>(id: string): Promise<Job<T>> {
    const response = await api.get<Job<T>>(
      `/jobs/${id}`,
    )

    return response.data
  },

  async list(): Promise<JobSummary[]> {
    const response = await api.get<JobSummary[]>(
      '/jobs',
    )

    return response.data
  },
}
