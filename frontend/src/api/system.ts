import { api } from './client'

import type {
  SystemHealth,
  SystemResources,
  SystemCapabilities,
} from '../types/system'

export const systemApi = {
  async health(): Promise<SystemHealth> {
    const response = await api.get<SystemHealth>(
      '/system/health',
    )

    return response.data
  },

  async resources(): Promise<SystemResources> {
    const response = await api.get<SystemResources>(
      '/system/resources',
    )

    return response.data
  },

  async capabilities(): Promise<SystemCapabilities> {
    const response = await api.get<SystemCapabilities>(
      '/system/capabilities',
    )

    return response.data
  },
}
