import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { Notification } from '@agency/shared'
import { useAuth } from '../auth/useAuth'
import { notificationsApi, type NotificationListParams, type NotificationListResponse } from '../lib/api/endpoints'
import { useSseStream } from './useSseStream'

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (params: NotificationListParams) => ['notifications', 'list', params] as const,
}

export const NOTIFICATION_POLL_INTERVAL_MS = 15_000

function updateNotificationCaches(
  queryClient: QueryClient,
  updater: (current: NotificationListResponse) => NotificationListResponse,
) {
  queryClient.setQueriesData<NotificationListResponse>({ queryKey: notificationKeys.all }, (current) =>
    current ? updater(current) : current,
  )
}

export function applyNotificationEvent(queryClient: QueryClient, payload: unknown) {
  const notification = (payload as { notification?: Notification } | null)?.notification
  if (!notification || typeof notification.id !== 'string') return
  updateNotificationCaches(queryClient, (current) => {
    const exists = current.items.some((item) => item.id === notification.id)
    if (exists) return current
    return {
      ...current,
      items: [notification, ...current.items].slice(0, current.pageSize),
      total: current.total + 1,
      unreadCount: current.unreadCount + (notification.readAt ? 0 : 1),
      latestSeq: Math.max(current.latestSeq ?? 0, notification.seq),
    }
  })
}

function invalidateRelatedQueries(queryClient: QueryClient) {
  for (const key of [['orders'], ['order'], ['refunds'], ['invoices'], ['contracts'], ['admin', 'refunds']]) {
    void queryClient.invalidateQueries({ queryKey: key, refetchType: 'active' })
  }
}

export function useNotifications(
  params: NotificationListParams = { pageSize: 20 },
  options: { enabled?: boolean; polling?: boolean } = {},
) {
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: () => notificationsApi.list(params),
    enabled: options.enabled ?? true,
    refetchInterval: options.polling ? NOTIFICATION_POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
  })
}

export function useNotificationMutations() {
  const queryClient = useQueryClient()

  const markRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: ({ notification }) => {
      updateNotificationCaches(queryClient, (current) => {
        const previous = current.items.find((item) => item.id === notification.id)
        const becameRead = Boolean(notification.readAt) && !previous?.readAt
        return {
          ...current,
          items: current.items.map((item) => (item.id === notification.id ? notification : item)),
          unreadCount: becameRead ? Math.max(0, current.unreadCount - 1) : current.unreadCount,
        }
      })
    },
  })

  const markAllRead = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      const now = new Date().toISOString()
      updateNotificationCaches(queryClient, (current) => ({
        ...current,
        items: current.items.map((item) => (item.readAt ? item : { ...item, readAt: now })),
        unreadCount: 0,
      }))
    },
  })

  return { markRead, markAllRead }
}

/**
 * Loads server notifications, listens to the per-user SSE stream and falls back
 * to periodic polling if the stream is disabled or unavailable.
 */
export function useNotificationFeed(options: { enabled?: boolean } = {}) {
  const enabled = options.enabled ?? true
  const queryClient = useQueryClient()
  const { mode, isPolling } = useSseStream({
    enabled,
    streamKey: 'notifications',
    buildPath: () => '/notifications/stream',
    onEvent: (event, data) => {
      if (event !== 'notification') return
      applyNotificationEvent(queryClient, data)
      invalidateRelatedQueries(queryClient)
    },
    onPolling: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
  const query = useNotifications({ pageSize: 20 }, { enabled, polling: isPolling })
  const mutations = useNotificationMutations()
  return { query, mutations, mode, isPolling }
}

export function useCurrentNotificationFeed() {
  const { status } = useAuth()
  return useNotificationFeed({ enabled: status === 'authenticated' })
}
