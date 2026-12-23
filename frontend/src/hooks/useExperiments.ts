import {
  useMutation,
  useQuery,
} from '@tanstack/react-query'

import {
  experimentsApi,
} from '../api/experiments'

import type {
  ExperimentFilters,
  ExperimentComparisonRequest,
} from '../types/experiments'

export function useExperiments(
  filters: ExperimentFilters = {},
) {
  return useQuery({
    queryKey: ['experiments', filters],

    queryFn: () =>
      experimentsApi.list(filters),

    staleTime: 5000,

    refetchInterval: 15000,
  })
}

export function useExperiment(
  id: string | null,
) {
  return useQuery({
    queryKey: ['experiment', id],

    queryFn: () =>
      experimentsApi.get(id!),

    enabled: Boolean(id),

    staleTime: 5000,
  })
}

export function useExperimentComparison() {
  return useMutation({
    mutationFn: (
      request: ExperimentComparisonRequest,
    ) => experimentsApi.compare(request),
  })
}
