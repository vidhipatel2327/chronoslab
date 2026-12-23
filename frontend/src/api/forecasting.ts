import { api } from './client'

import type { Job } from '../types/jobs'
import type { ForecastRequest } from '../types/forecasting'

export const forecastingApi = {
  async submit(
    request: ForecastRequest,
  ): Promise<Job> {
    const response = await api.post<Job>(
      '/forecast',
      request,
    )

    return response.data
  },
}
