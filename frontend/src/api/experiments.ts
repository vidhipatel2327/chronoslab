import { api } from './client'

import type {
  ExperimentRecord,
  ExperimentFilters,
  ExperimentComparisonRequest,
  ExperimentComparisonResponse,
} from '../types/experiments'

export const experimentsApi = {
  async list(
    filters: ExperimentFilters = {},
  ): Promise<ExperimentRecord[]> {
    const response = await api.get<
      ExperimentRecord[]
    >('/experiments', {
      params: {
        limit: filters.limit ?? 1000,
        status: filters.status,
      },
    })

    return response.data
  },

  async get(
    id: string,
  ): Promise<ExperimentRecord> {
    const response = await api.get<
      ExperimentRecord
    >(
      `/experiments/${encodeURIComponent(id)}`,
    )

    return response.data
  },

  async compare(
    request: ExperimentComparisonRequest,
  ): Promise<ExperimentComparisonResponse> {
    const response = await api.post<
      ExperimentComparisonResponse
    >(
      '/experiments/compare',
      request,
    )

    return response.data
  },
}
