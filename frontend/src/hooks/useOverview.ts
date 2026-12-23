import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

export interface OverviewExperiment {
  id: string
  name: string
  model_name: string
  status: string
  metrics: Record<string, number | null>
  created_at: string
}

export interface OverviewJob {
  id: string
  name: string
  status: string
  progress: number
  message: string
}

export function useOverview() {
  return useQuery({
    queryKey: ['overview'],
    queryFn: async () => {
      const [datasets, experiments, models, jobs] =
        await Promise.all([
          api.get<unknown[]>('/datasets'),
          api.get<OverviewExperiment[]>('/experiments'),
          api.get<unknown[]>('/registry'),
          api.get<OverviewJob[]>('/jobs'),
        ])

      return {
        datasets: datasets.data.length,
        experiments: experiments.data,
        models: models.data.length,
        jobs: jobs.data,
      }
    },
    refetchInterval: 5000,
    retry: false,
  })
}
