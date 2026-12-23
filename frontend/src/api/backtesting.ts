import { api } from './client'

import type { Job } from '../types/jobs'
import type { BacktestRequest } from '../types/backtesting'

export const backtestingApi = {
  async submit(
    request: BacktestRequest,
  ): Promise<Job> {
    const response = await api.post<Job>(
      '/backtest',
      request,
    )

    return response.data
  },
}
