import { api } from './client'

import type {
  Dataset,
  DatasetPreview,
  SampleDataset,
  DatasetProfile,
  CorrelationResult,
  DistributionResult,
} from '../types/datasets'

export const datasetsApi = {
  async list(): Promise<Dataset[]> {
    const response = await api.get<Dataset[]>('/datasets')
    return response.data
  },

  async get(id: string): Promise<Dataset> {
    const response = await api.get<Dataset>(
      `/datasets/${id}`,
    )
    return response.data
  },

  async upload(file: File): Promise<Dataset> {
    const form = new FormData()
    form.append('file', file)

    const response = await api.post<Dataset>(
      '/datasets/upload',
      form,
      { timeout: 120000 },
    )

    return response.data
  },

  async preview(
    id: string,
    limit = 25,
    offset = 0,
  ): Promise<DatasetPreview> {
    const response = await api.get<DatasetPreview>(
      `/datasets/${id}/preview`,
      { params: { limit, offset } },
    )

    return response.data
  },

  async profile(id: string): Promise<DatasetProfile> {
    const response = await api.get(
      `/datasets/${id}/profile`,
    )

    return response.data
  },

  async correlations(
    id: string,
    method = 'pearson',
  ): Promise<CorrelationResult> {
    const response = await api.get(
      `/datasets/${id}/correlations`,
      { params: { method } },
    )

    return response.data
  },

  async distribution(
    id: string,
    column: string,
    bins = 30,
  ): Promise<DistributionResult> {
    const response = await api.get(
      `/datasets/${id}/distribution`,
      { params: { column, bins } },
    )

    return response.data
  },

  async samples(): Promise<SampleDataset[]> {
    const response = await api.get<SampleDataset[]>(
      '/samples',
    )

    return response.data
  },

  async importSample(id: string): Promise<Dataset> {
    const response = await api.post<Dataset>(
      `/samples/${encodeURIComponent(id)}/import`,
    )

    return response.data
  },

  async importEnergy(): Promise<Dataset> {
    const response = await api.post<Dataset>(
      '/samples/energy/import',
    )

    return response.data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/datasets/${id}`)
  },
}
