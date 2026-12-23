import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ContractCreateInput,
  ContractSignConfirmInput,
  ContractSignOtpRequestInput,
  ContractUpdateInput,
  InvoiceCreateInput,
} from '@agency/shared'
import {
  adminApi,
  contractsApi,
  invoicesApi,
  type ContractListParams,
  type InvoiceListParams,
} from '../lib/api/endpoints'
import { orderKeys } from './useOrders'

export const invoiceKeys = {
  all: ['invoices'] as const,
  list: (params: InvoiceListParams) => ['invoices', 'list', params] as const,
  detail: (id: string) => ['invoices', 'detail', id] as const,
}

export const contractKeys = {
  all: ['contracts'] as const,
  list: (params: ContractListParams) => ['contracts', 'list', params] as const,
  detail: (id: string) => ['contracts', 'detail', id] as const,
}

export const adminInvoiceKeys = {
  all: ['admin', 'invoices'] as const,
  list: (params: InvoiceListParams) => ['admin', 'invoices', 'list', params] as const,
  detail: (id: string) => ['admin', 'invoices', 'detail', id] as const,
}

export const adminContractKeys = {
  all: ['admin', 'contracts'] as const,
  list: (params: ContractListParams) => ['admin', 'contracts', 'list', params] as const,
  detail: (id: string) => ['admin', 'contracts', 'detail', id] as const,
}

function useInvalidateOrders() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: orderKeys.all })
    void queryClient.invalidateQueries({ queryKey: ['order'] })
  }
}

export function useInvoices(params: InvoiceListParams = {}, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: invoiceKeys.list(params),
    queryFn: () => invoicesApi.list(params),
    enabled: options.enabled ?? true,
  })
}

export function useInvoiceDetail(id: string | null) {
  return useQuery({
    queryKey: invoiceKeys.detail(id ?? ''),
    queryFn: async () => (await invoicesApi.get(id as string)).invoice,
    enabled: Boolean(id),
  })
}

export function useDownloadInvoice() {
  return useMutation({
    mutationFn: ({ id, scope = 'customer' }: { id: string; scope?: 'customer' | 'admin' }) =>
      scope === 'admin' ? adminApi.downloadInvoice(id) : invoicesApi.download(id),
  })
}

export function useContracts(params: ContractListParams = {}, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: contractKeys.list(params),
    queryFn: () => contractsApi.list(params),
    enabled: options.enabled ?? true,
  })
}

export function useContractDetail(id: string | null) {
  return useQuery({
    queryKey: contractKeys.detail(id ?? ''),
    queryFn: async () => (await contractsApi.get(id as string)).contract,
    enabled: Boolean(id),
  })
}

export function useContractDownload() {
  return useMutation({
    mutationFn: ({ id, scope = 'customer' }: { id: string; scope?: 'customer' | 'admin' }) =>
      scope === 'admin' ? adminApi.downloadContract(id) : contractsApi.download(id),
  })
}

export function useRequestContractSignOtp() {
  return useMutation({
    mutationFn: ({ id, input = {} }: { id: string; input?: ContractSignOtpRequestInput }) =>
      contractsApi.requestSignOtp(id, input),
  })
}

export function useConfirmContractSign() {
  const queryClient = useQueryClient()
  const invalidateOrders = useInvalidateOrders()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ContractSignConfirmInput }) => contractsApi.confirmSign(id, input),
    onSuccess: ({ contract }) => {
      queryClient.setQueryData(contractKeys.detail(contract.id), contract)
      void queryClient.invalidateQueries({ queryKey: contractKeys.all })
      invalidateOrders()
    },
  })
}

export function useContractVerify(hash: string | null) {
  return useQuery({
    queryKey: ['contracts', 'verify', hash],
    queryFn: () => contractsApi.verify(hash as string),
    enabled: Boolean(hash),
    retry: false,
  })
}

export function useAdminInvoices(params: InvoiceListParams = {}, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: adminInvoiceKeys.list(params),
    queryFn: () => adminApi.invoices(params),
    enabled: options.enabled ?? true,
  })
}

export function useAdminInvoiceDetail(id: string | null) {
  return useQuery({
    queryKey: adminInvoiceKeys.detail(id ?? ''),
    queryFn: async () => (await adminApi.getInvoice(id as string)).invoice,
    enabled: Boolean(id),
  })
}

export function useCreateAdminInvoice() {
  const queryClient = useQueryClient()
  const invalidateOrders = useInvalidateOrders()
  return useMutation({
    mutationFn: (input: InvoiceCreateInput) => adminApi.createInvoice(input),
    onSuccess: ({ invoice }) => {
      queryClient.setQueryData(adminInvoiceKeys.detail(invoice.id), invoice)
      void queryClient.invalidateQueries({ queryKey: adminInvoiceKeys.all })
      invalidateOrders()
    },
  })
}

export function useRegenerateAdminInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => adminApi.regenerateInvoice(id),
    onSuccess: ({ invoice }) => {
      queryClient.setQueryData(adminInvoiceKeys.detail(invoice.id), invoice)
      void queryClient.invalidateQueries({ queryKey: adminInvoiceKeys.all })
    },
  })
}

export function useVoidAdminInvoice() {
  const queryClient = useQueryClient()
  const invalidateOrders = useInvalidateOrders()
  return useMutation({
    mutationFn: (id: string) => adminApi.voidInvoice(id),
    onSuccess: ({ invoice }) => {
      queryClient.setQueryData(adminInvoiceKeys.detail(invoice.id), invoice)
      void queryClient.invalidateQueries({ queryKey: adminInvoiceKeys.all })
      invalidateOrders()
    },
  })
}

export function useAdminContracts(params: ContractListParams = {}, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: adminContractKeys.list(params),
    queryFn: () => adminApi.contracts(params),
    enabled: options.enabled ?? true,
  })
}

export function useAdminContractDetail(id: string | null) {
  return useQuery({
    queryKey: adminContractKeys.detail(id ?? ''),
    queryFn: async () => (await adminApi.getContract(id as string)).contract,
    enabled: Boolean(id),
  })
}

export function useCreateAdminContract() {
  const queryClient = useQueryClient()
  const invalidateOrders = useInvalidateOrders()
  return useMutation({
    mutationFn: (input: ContractCreateInput) => adminApi.createContract(input),
    onSuccess: ({ contract }) => {
      queryClient.setQueryData(adminContractKeys.detail(contract.id), contract)
      void queryClient.invalidateQueries({ queryKey: adminContractKeys.all })
      invalidateOrders()
    },
  })
}

export function useUpdateAdminContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ContractUpdateInput }) => adminApi.updateContract(id, input),
    onSuccess: ({ contract }) => {
      queryClient.setQueryData(adminContractKeys.detail(contract.id), contract)
      void queryClient.invalidateQueries({ queryKey: adminContractKeys.all })
    },
  })
}

export function useSendAdminContract() {
  const queryClient = useQueryClient()
  const invalidateOrders = useInvalidateOrders()
  return useMutation({
    mutationFn: (id: string) => adminApi.sendContract(id),
    onSuccess: ({ contract }) => {
      queryClient.setQueryData(adminContractKeys.detail(contract.id), contract)
      void queryClient.invalidateQueries({ queryKey: adminContractKeys.all })
      invalidateOrders()
    },
  })
}

export function useCancelAdminContract() {
  const queryClient = useQueryClient()
  const invalidateOrders = useInvalidateOrders()
  return useMutation({
    mutationFn: (id: string) => adminApi.cancelContract(id),
    onSuccess: ({ contract }) => {
      queryClient.setQueryData(adminContractKeys.detail(contract.id), contract)
      void queryClient.invalidateQueries({ queryKey: adminContractKeys.all })
      invalidateOrders()
    },
  })
}

export function useRegenerateAdminContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => adminApi.regenerateContract(id),
    onSuccess: ({ contract }) => {
      queryClient.setQueryData(adminContractKeys.detail(contract.id), contract)
      void queryClient.invalidateQueries({ queryKey: adminContractKeys.all })
    },
  })
}
