import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, apiSseRequest, type SseHandler } from '../lib/api/client'

export type SseStreamMode = 'off' | 'connecting' | 'live' | 'polling'

export type UseSseStreamOptions = {
  enabled: boolean
  /** Identifies the stream; changing it reconnects from a clean cursor. */
  streamKey: string
  /** Builds the stream path from the last received event id (or null on first connect). */
  buildPath: (lastEventId: string | null) => string
  onEvent: SseHandler
  /** Called whenever the connection enters polling fallback mode. */
  onPolling?: () => void
}

const MAX_BACKOFF_MS = 20_000
const POLLING_RETRY_MS = 60_000

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

function isPermanentFallbackError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false
  return (
    error.status === 401 ||
    error.status === 403 ||
    error.status === 404 ||
    error.status === 429 ||
    error.code === 'realtime_disabled' ||
    error.code === 'sse_connection_limit'
  )
}

/**
 * Keeps a fetch-based SSE stream open with Last-Event-ID replay and automatic
 * reconnects. When SSE is unavailable, disabled, or the connection limit is
 * reached, the hook switches to polling mode so callers can fall back to
 * periodic refetching instead of showing stale data.
 */
export function useSseStream({ enabled, streamKey, buildPath, onEvent, onPolling }: UseSseStreamOptions) {
  // State is keyed by stream so a new stream shows "connecting" until the next
  // SSE event arrives, without setting state synchronously inside an effect.
  const [streamState, setStreamState] = useState<{ streamKey: string; mode: SseStreamMode }>(() => ({
    streamKey,
    mode: 'connecting',
  }))
  const mode: SseStreamMode = !enabled ? 'off' : streamState.streamKey === streamKey ? streamState.mode : 'connecting'

  const onEventRef = useRef(onEvent)
  const onPollingRef = useRef(onPolling)
  const buildPathRef = useRef(buildPath)
  const lastEventIdRef = useRef<string | null>(null)

  useEffect(() => {
    onEventRef.current = onEvent
    onPollingRef.current = onPolling
    buildPathRef.current = buildPath
  }, [onEvent, onPolling, buildPath])

  const handleEvent = useCallback<SseHandler>((event, data, id) => {
    if (id) lastEventIdRef.current = id
    onEventRef.current(event, data, id)
  }, [])

  useEffect(() => {
    if (!enabled) return

    lastEventIdRef.current = null

    let disposed = false
    let controller: AbortController | null = null
    let retryTimer: number | null = null
    let attempt = 0
    let polling = false

    const clearRetry = () => {
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer)
        retryTimer = null
      }
    }

    const enterPolling = () => {
      if (disposed) return
      polling = true
      setStreamState({ streamKey, mode: 'polling' })
      onPollingRef.current?.()
      clearRetry()
      retryTimer = window.setTimeout(() => {
        if (disposed) return
        polling = false
        attempt = 0
        void connect()
      }, POLLING_RETRY_MS)
    }

    const scheduleReconnect = () => {
      if (disposed || polling) return
      const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** Math.min(attempt, 5))
      attempt += 1
      retryTimer = window.setTimeout(() => {
        retryTimer = null
        void connect()
      }, delay)
    }

    const connect = async () => {
      if (disposed || polling) return
      clearRetry()
      controller?.abort()
      const currentController = new AbortController()
      controller = currentController
      try {
        await apiSseRequest(buildPathRef.current(lastEventIdRef.current), {
          method: 'GET',
          lastEventId: lastEventIdRef.current,
          signal: currentController.signal,
          onEvent: (event, data, id) => {
            if (disposed) return
            attempt = 0
            if (event === 'connected') setStreamState({ streamKey, mode: 'live' })
            handleEvent(event, data, id)
          },
        })
        if (!disposed) scheduleReconnect()
      } catch (error) {
        if (disposed || isAbortError(error)) return
        if (isPermanentFallbackError(error)) {
          enterPolling()
          return
        }
        scheduleReconnect()
      }
    }

    void connect()

    return () => {
      disposed = true
      clearRetry()
      controller?.abort()
    }
  }, [enabled, streamKey, handleEvent])

  return { mode, isPolling: mode === 'polling' }
}
