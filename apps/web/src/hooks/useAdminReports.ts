import { useQuery } from '@tanstack/react-query'
import {
  adminApi,
  type AuditLogParams,
  type ContractReportParams,
  type InvoiceReportParams,
  type PaymentReportParams,
  type ReportRangeParams,
} from '../lib/api/endpoints'

export const reportKeys = {
  all: ['admin', 'reports'] as const,
  overview: (params: ReportRangeParams) => ['admin', 'reports', 'overview', params] as const,
  invoices: (params: InvoiceReportParams) => ['admin', 'reports', 'invoices', params] as const,
  payments: (params: PaymentReportParams) => ['admin', 'reports', 'payments', params] as const,
  contracts: (params: ContractReportParams) => ['admin', 'reports', 'contracts', params] as const,
  auditAll: ['admin', 'audit-logs'] as const,
  auditLogs: (params: AuditLogParams) => ['admin', 'audit-logs', params] as const,
}

export function useReportOverview(params: ReportRangeParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: reportKeys.overview(params),
    queryFn: () => adminApi.reportOverview(params),
    enabled: options.enabled ?? true,
  })
}

export function useInvoiceReport(params: InvoiceReportParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: reportKeys.invoices(params),
    queryFn: () => adminApi.reportInvoices(params),
    enabled: options.enabled ?? true,
  })
}

export function usePaymentReport(params: PaymentReportParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: reportKeys.payments(params),
    queryFn: () => adminApi.reportPayments(params),
    enabled: options.enabled ?? true,
  })
}

export function useContractReport(params: ContractReportParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: reportKeys.contracts(params),
    queryFn: () => adminApi.reportContracts(params),
    enabled: options.enabled ?? true,
  })
}

export function useAuditLogs(params: AuditLogParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: reportKeys.auditLogs(params),
    queryFn: () => adminApi.auditLogs(params),
    enabled: options.enabled ?? true,
  })
}
