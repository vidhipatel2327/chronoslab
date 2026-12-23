import { api } from './client'

import type { Job } from '../types/jobs'

import type {
  RegisteredModel,
  ArtifactVerification,
  RegisteredForecastRequest,
} from '../types/registry'

export const registryApi = {
  async list(
    name?: string,
  ): Promise<RegisteredModel[]> {
    const response = await api.get<
      RegisteredModel[]
    >('/registry', {
      params: { name },
    })

    return response.data
  },

  async get(
    id: string,
  ): Promise<RegisteredModel> {
    const response = await api.get<
      RegisteredModel
    >(
      `/registry/${encodeURIComponent(id)}`,
    )

    return response.data
  },

  async verify(
    id: string,
  ): Promise<ArtifactVerification> {
    const response = await api.get<
      ArtifactVerification
    >(
      `/registry/${encodeURIComponent(id)}/verify`,
    )

    return response.data
  },

  async archive(
    id: string,
  ): Promise<RegisteredModel> {
    const response = await api.post<
      RegisteredModel
    >(
      `/registry/${encodeURIComponent(id)}/archive`,
    )

    return response.data
  },

  async forecast(
    id: string,
    request: RegisteredForecastRequest,
  ): Promise<Job> {
    const response = await api.post<Job>(
      `/registry/${encodeURIComponent(id)}/forecast`,
      request,
    )

    return response.data
  },
}
