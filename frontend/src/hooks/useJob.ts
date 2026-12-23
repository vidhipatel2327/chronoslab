import { useQuery } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'

export function useJob<T>(id: string | null) {
  return useQuery({
    queryKey: ['jobs', id],

    queryFn: () => jobsApi.get<T>(id!),

    enabled: Boolean(id),

    refetchInterval: (query) => {
      const status = query.state.data?.status

      if (
        status === 'completed' ||
        status === 'failed' ||
        query.state.status === 'error'
      ) {
        return false
      }

      return 750
    },

    retry: false,
  })
}
