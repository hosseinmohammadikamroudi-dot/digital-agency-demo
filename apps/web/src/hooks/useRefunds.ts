import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { RefundApproveInput, RefundRejectInput, RefundRequestInput } from '@agency/shared'
import { adminApi, ordersApi, type RefundListParams } from '../lib/api/endpoints'

export const refundKeys = {
  all: ['refunds'] as const,
  customerList: (params: RefundListParams) => ['refunds', 'customer', params] as const,
  adminAll: ['admin', 'refunds'] as const,
  adminList: (params: RefundListParams) => ['admin', 'refunds', 'list', params] as const,
}

function invalidateOrderQueries(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ['orders'] })
  void queryClient.invalidateQueries({ queryKey: ['order'] })
}

export function useCustomerRefunds(params: RefundListParams = {}, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: refundKeys.customerList(params),
    queryFn: () => ordersApi.refunds(params),
    enabled: options.enabled ?? true,
  })
}

export function useRequestRefund() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ paymentId, input }: { paymentId: string; input: RefundRequestInput }) =>
      ordersApi.requestRefund(paymentId, input),
    onSuccess: ({ refund }) => {
      void queryClient.invalidateQueries({ queryKey: refundKeys.all })
      invalidateOrderQueries(queryClient)
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      return refund
    },
  })
}

export function useAdminRefunds(params: RefundListParams = {}, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: refundKeys.adminList(params),
    queryFn: () => adminApi.refunds(params),
    enabled: options.enabled ?? true,
  })
}

export function useApproveRefund() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RefundApproveInput }) => adminApi.approveRefund(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: refundKeys.adminAll })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] })
      void queryClient.invalidateQueries({ queryKey: ['refunds'] })
      invalidateOrderQueries(queryClient)
    },
  })
}

export function useRejectRefund() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RefundRejectInput }) => adminApi.rejectRefund(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: refundKeys.adminAll })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] })
      void queryClient.invalidateQueries({ queryKey: ['refunds'] })
      invalidateOrderQueries(queryClient)
    },
  })
}
