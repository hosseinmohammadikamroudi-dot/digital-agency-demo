import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Estimate, EstimateInput } from '@agency/shared'
import { estimatesApi } from '../lib/api/endpoints'

export const estimateKeys = {
  all: ['estimates'] as const,
}

export function useEstimates() {
  return useQuery({
    queryKey: estimateKeys.all,
    queryFn: async () => (await estimatesApi.list()).items,
  })
}

export function useCreateEstimate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: EstimateInput): Promise<Estimate> => (await estimatesApi.create(input)).estimate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: estimateKeys.all })
    },
  })
}
