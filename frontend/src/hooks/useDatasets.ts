import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { datasetsApi } from '../api/datasets'

export function useDatasets() {
  return useQuery({
    queryKey: ['datasets'],
    queryFn: datasetsApi.list,
  })
}

export function useDatasetProfile(id: string | null) {
  return useQuery({
    queryKey: ['datasets', id, 'profile'],
    queryFn: () => datasetsApi.profile(id!),
    enabled: Boolean(id),
    staleTime: 60000,
  })
}

export function useDatasetPreview(
  id: string | null,
  limit = 25,
  offset = 0,
) {
  return useQuery({
    queryKey: ['datasets', id, 'preview', limit, offset],
    queryFn: () => datasetsApi.preview(id!, limit, offset),
    enabled: Boolean(id),
  })
}

export function useCorrelations(
  id: string | null,
  method = 'pearson',
) {
  return useQuery({
    queryKey: ['datasets', id, 'correlations', method],
    queryFn: () => datasetsApi.correlations(id!, method),
    enabled: Boolean(id),
    staleTime: 60000,
  })
}

export function useDistribution(
  id: string | null,
  column: string,
  bins = 30,
) {
  return useQuery({
    queryKey: ['datasets', id, 'distribution', column, bins],
    queryFn: () => datasetsApi.distribution(id!, column, bins),
    enabled: Boolean(id && column),
    staleTime: 60000,
  })
}

export function useUploadDataset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: datasetsApi.upload,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['datasets'],
      })

      await queryClient.invalidateQueries({
        queryKey: ['overview'],
      })
    },
  })
}

export function useImportSample() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string = 'energy') => datasetsApi.importSample(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['datasets'],
      })

      await queryClient.invalidateQueries({
        queryKey: ['overview'],
      })
    },
  })
}

export function useDeleteDataset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: datasetsApi.remove,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['datasets'],
      })

      await queryClient.invalidateQueries({
        queryKey: ['overview'],
      })
    },
  })
}


export function useSamples() {
  return useQuery({
    queryKey: ['samples'],
    queryFn: datasetsApi.samples,
    staleTime: 60000,
  })
}
