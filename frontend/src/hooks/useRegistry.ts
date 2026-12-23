import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { registryApi } from '../api/registry'

import type {
  RegisteredForecastRequest,
} from '../types/registry'

export function useRegisteredModels(
  name?: string,
) {
  return useQuery({
    queryKey: ['registry', name],

    queryFn: () => registryApi.list(name),

    staleTime: 5000,

    refetchInterval: 15000,
  })
}

export function useRegisteredModel(
  id: string | null,
) {
  return useQuery({
    queryKey: ['registered-model', id],

    queryFn: () => registryApi.get(id!),

    enabled: Boolean(id),

    staleTime: 5000,
  })
}

export function useArtifactVerification() {
  return useMutation({
    mutationFn: (id: string) =>
      registryApi.verify(id),
  })
}

export function useRegisteredForecast() {
  return useMutation({
    mutationFn: ({
      id,
      request,
    }: {
      id: string
      request: RegisteredForecastRequest
    }) => registryApi.forecast(id, request),
  })
}


export function useArchiveModel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      registryApi.archive(id),

    onSuccess: async (record) => {
      queryClient.setQueryData(
        ['registered-model', record.id],
        record,
      )

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['registry'],
        }),

        queryClient.invalidateQueries({
          queryKey: [
            'registered-model',
            record.id,
          ],
        }),
      ])
    },
  })
}
