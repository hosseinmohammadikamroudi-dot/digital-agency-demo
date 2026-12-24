import { useCallback, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { OrderEvent } from '@agency/shared'
import { useSseStream } from './useSseStream'

export const ORDER_POLL_INTERVAL_MS = 10_000

export function useOrderStream(orderId: string | null, options: { enabled?: boolean } = {}) {
  const queryClient = useQueryClient()
  const enabled = Boolean(orderId) && (options.enabled ?? true)

  const invalidateOrder = useCallback(() => {
    if (!orderId) return
    void queryClient.invalidateQueries({ queryKey: ['order', orderId] })
    void queryClient.invalidateQueries({ queryKey: ['orders'] })
  }, [orderId, queryClient])

  const { mode, isPolling } = useSseStream({
    enabled,
    streamKey: `order:${orderId ?? ''}`,
    buildPath: () => `/orders/${encodeURIComponent(orderId ?? '')}/stream`,
    onEvent: (event, data) => {
      if (event !== 'order_event') return
      const orderEvent = (data as { event?: OrderEvent } | null)?.event
      if (orderEvent) {
        const current = queryClient.getQueryData<unknown>(['order', orderId])
        if (current && typeof current === 'object') {
          const order = current as { events?: OrderEvent[] }
          const events = order.events ?? []
          if (!events.some((item) => item.id === orderEvent.id)) {
            queryClient.setQueryData(['order', orderId], {
              ...order,
              events: [...events, orderEvent].sort((a, b) => a.seq - b.seq),
            })
          }
        }
      }
      invalidateOrder()
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onPolling: invalidateOrder,
  })

  // Polling fallback keeps the order, chat, payments and timeline fresh when SSE is disabled.
  useEffect(() => {
    if (!enabled || !isPolling) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') invalidateOrder()
    }, ORDER_POLL_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [enabled, isPolling, invalidateOrder])

  return { mode, isPolling }
}
