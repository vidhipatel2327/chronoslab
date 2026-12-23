import { api } from './client'

import type { Job } from '../types/jobs'

import type {
  ExplainabilityRequest,
} from '../types/explainability'

export const explainabilityApi = {
  async submit(
    request: ExplainabilityRequest,
  ): Promise<Job> {
    const response = await api.post<Job>(
      '/explainability/shap',
      request,
    )

    return response.data
  },
}
