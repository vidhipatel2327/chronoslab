import { useQuery } from '@tanstack/react-query'
import { systemApi } from '../api/system'

export function useHealth() {
  return useQuery({
    queryKey: ['system', 'health'],
    queryFn: systemApi.health,
    refetchInterval: 5000,
    retry: false,
  })
}

export function useResources() {
  return useQuery({
    queryKey: ['system', 'resources'],
    queryFn: systemApi.resources,
    refetchInterval: 3000,
    retry: false,
  })
}

export function useCapabilities() {
  return useQuery({
    queryKey: ['system', 'capabilities'],
    queryFn: systemApi.capabilities,
    staleTime: 60000,
    retry: false,
  })
}
