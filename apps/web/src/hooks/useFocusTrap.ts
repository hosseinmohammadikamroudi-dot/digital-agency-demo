import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function getFocusable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true',
  )
}

export type FocusTrapOptions = {
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Restore focus to the element that was focused before activation. Defaults to true. */
  restoreFocus?: boolean
}

/**
 * Traps Tab/Shift+Tab focus inside the referenced container while active,
 * closes on Escape, focuses the first focusable element on open and restores
 * focus to the trigger element on close.
 */
export function useFocusTrap<T extends HTMLElement>(
  active: boolean,
  onEscape?: () => void,
  options: FocusTrapOptions = {},
) {
  const containerRef = useRef<T>(null)
  const onEscapeRef = useRef(onEscape)
  const initialFocusRef = useRef(options.initialFocusRef)
  const restoreFocus = options.restoreFocus ?? true
  const focusOptionRef = options.initialFocusRef

  useEffect(() => {
    onEscapeRef.current = onEscape
    initialFocusRef.current = focusOptionRef
  }, [onEscape, focusOptionRef])

  useEffect(() => {
    if (!active) return
    const container = containerRef.current
    if (!container) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null

    const focusInitial = () => {
      const preferred = initialFocusRef.current?.current
      if (preferred && container.contains(preferred)) {
        preferred.focus()
        return
      }
      const autoFocus = container.querySelector<HTMLElement>('[data-autofocus]')
      const target = autoFocus ?? getFocusable(container)[0] ?? container
      if (target === container && !container.hasAttribute('tabindex')) container.setAttribute('tabindex', '-1')
      target.focus()
    }
    const frame = window.requestAnimationFrame(focusInitial)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onEscapeRef.current?.()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = getFocusable(container)
      if (!focusable.length) {
        event.preventDefault()
        container.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const current = document.activeElement
      if (event.shiftKey) {
        if (current === first || current === container || !container.contains(current)) {
          event.preventDefault()
          last.focus()
        }
      } else if (current === last || current === container || !container.contains(current)) {
        event.preventDefault()
        first.focus()
      }
    }

    container.addEventListener('keydown', onKeyDown)
    return () => {
      window.cancelAnimationFrame(frame)
      container.removeEventListener('keydown', onKeyDown)
      if (restoreFocus && previous && previous.isConnected) previous.focus()
    }
  }, [active, restoreFocus])

  return containerRef
}
