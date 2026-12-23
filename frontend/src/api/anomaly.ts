import { api } from './client'

import type { Job } from '../types/jobs'
import type { AnomalyRequest } from '../types/anomaly'

export const anomalyApi = {
  async submit(request: AnomalyRequest): Promise<Job> {
    const response = await api.post<Job>(
      '/anomalies',
      request,
    )

    return response.data
  },
}
