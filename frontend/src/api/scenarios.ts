import { api } from './client'

import type { Job } from '../types/jobs'

import type {
  ScenarioRequest,
  SensitivityRequest,
} from '../types/scenarios'

export const scenariosApi = {
  async simulate(
    request: ScenarioRequest,
  ): Promise<Job> {
    const response = await api.post<Job>(
      '/explainability/scenarios',
      request,
    )

    return response.data
  },

  async sensitivity(
    request: SensitivityRequest,
  ): Promise<Job> {
    const response = await api.post<Job>(
      '/explainability/sensitivity',
      request,
    )

    return response.data
  },
}
