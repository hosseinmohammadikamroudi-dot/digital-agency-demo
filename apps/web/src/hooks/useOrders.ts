import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Order, OrderCreateInput, OrderStatusUpdate, PaymentCreateInput } from '@agency/shared'
import { ordersApi, putFileToStorage } from '../lib/api/endpoints'

export const orderKeys = {
  all: ['orders'] as const,
  list: ['orders', 'list'] as const,
  detail: (id: string) => ['order', id] as const,
}

export function useOrders(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: orderKeys.list,
    queryFn: async () => {
      const response = await ordersApi.listDetailed()
      return response.items
    },
    enabled: options.enabled ?? true,
  })
}

export function useOrder(id: string | null) {
  return useQuery({
    queryKey: orderKeys.detail(id ?? ''),
    queryFn: async () => (await ordersApi.get(id as string)).order,
    enabled: Boolean(id),
  })
}

function useInvalidateOrders() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: orderKeys.all })
    void queryClient.invalidateQueries({ queryKey: ['order'] })
  }
}

export function useCreateOrder() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateOrders()
  return useMutation({
    mutationFn: async (input: OrderCreateInput): Promise<Order> => (await ordersApi.create(input)).order,
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order)
      invalidate()
      void queryClient.invalidateQueries({ queryKey: ['estimates'] })
    },
  })
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: OrderStatusUpdate }): Promise<Order> =>
      (await ordersApi.updateStatus(id, input)).order,
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order)
      void queryClient.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

export function useSendOrderMessage(orderId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: string) => ordersApi.sendMessage(orderId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
      void queryClient.invalidateQueries({ queryKey: orderKeys.list })
    },
  })
}

export function useUploadOrderFile(orderId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      const mimeType = file.type || 'application/octet-stream'
      const presign = await ordersApi.presignUpload({
        name: file.name,
        mimeType,
        size: file.size,
        orderId,
      })
      await putFileToStorage(presign.uploadUrl, presign.headers, file)
      const response = await ordersApi.attachFile(orderId, {
        name: file.name,
        mimeType,
        size: file.size,
        storageKey: presign.key,
      })
      return response.file
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
      void queryClient.invalidateQueries({ queryKey: orderKeys.list })
    },
  })
}

export function useDownloadOrderFile(orderId: string) {
  return useMutation({
    mutationFn: async (fileId: string) => {
      const response = await ordersApi.downloadFile(orderId, fileId)
      return response.url
    },
  })
}

export function useCreatePayment(orderId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PaymentCreateInput = {}) => ordersApi.createPayment(orderId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
      void queryClient.invalidateQueries({ queryKey: orderKeys.list })
    },
  })
}

export function useConfirmPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ orderId, paymentId }: { orderId: string; paymentId: string }) =>
      (await ordersApi.confirmPayment(orderId, paymentId)).order,
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order)
      void queryClient.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}
