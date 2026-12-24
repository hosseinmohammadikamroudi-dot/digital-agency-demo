import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpLeft, Bot, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import type { AssistantLink, AssistantMessage } from '@agency/shared'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { streamAssistantChat } from '../../lib/api/endpoints'
import { getAssistantReply, quickQuestions } from './assistantRules'

type ChatMessage = {
  id: string
  role: 'assistant' | 'user'
  text: string
  links?: AssistantLink[]
  source?: 'ai' | 'fallback'
  pending?: boolean
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'سلام! من راهنمای هوشمند استودیو هستم. درباره خدمات، برآورد هزینه، فرایند همکاری یا وضعیت سفارش‌تان سؤال دارید؟',
  source: 'fallback',
}

function toApiMessages(messages: ChatMessage[]): AssistantMessage[] {
  return messages
    .filter((message) => !message.pending && message.text.trim().length > 0)
    .slice(-20)
    .map((message) => ({ role: message.role, content: message.text.trim() }))
}

export default function AssistantWidget() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE])
  const [busy, setBusy] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const idRef = useRef(0)
  const panelId = useId()
  const titleId = useId()
  const panelRef = useFocusTrap<HTMLElement>(open, () => setOpen(false), { initialFocusRef: inputRef })

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
    }
  }, [open, messages])

  useEffect(() => () => abortRef.current?.abort(), [])

  const patchMessage = (id: string, patch: Partial<ChatMessage>) => {
    setMessages((items) => items.map((message) => (message.id === id ? { ...message, ...patch } : message)))
  }

  const send = async (value: string) => {
    const question = value.trim()
    if (!question || busy) return
    idRef.current += 1
    const stamp = idRef.current
    const userId = `user-${stamp}`
    const answerId = `answer-${stamp}`
    const nextMessages: ChatMessage[] = [
      ...messages,
      { id: userId, role: 'user', text: question },
      { id: answerId, role: 'assistant', text: '', pending: true },
    ]
    setMessages(nextMessages)
    setDraft('')
    setBusy(true)
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const apiMessages = toApiMessages(nextMessages)
    let streamed = false

    try {
      await streamAssistantChat(
        apiMessages,
        {
          onMeta: (source) => patchMessage(answerId, { source }),
          onDelta: (delta) => {
            streamed = true
            setMessages((items) =>
              items.map((message) =>
                message.id === answerId ? { ...message, text: message.text + delta, pending: false } : message,
              ),
            )
          },
          onDone: (response) => {
            patchMessage(answerId, {
              text: response.reply,
              source: response.source,
              links: response.links,
              pending: false,
            })
          },
        },
        controller.signal,
      )
      setMessages((items) =>
        items.map((message) => {
          if (message.id !== answerId) return message
          if (message.text.trim()) return { ...message, pending: false }
          const fallbackReply = getAssistantReply(question)
          return {
            ...message,
            text: fallbackReply.text,
            links: [{ href: fallbackReply.href, label: fallbackReply.linkLabel }],
            source: 'fallback',
            pending: false,
          }
        }),
      )
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (!streamed) {
        const fallbackReply = getAssistantReply(question)
        patchMessage(answerId, {
          text: fallbackReply.text,
          links: [{ href: fallbackReply.href, label: fallbackReply.linkLabel }],
          source: 'fallback',
          pending: false,
        })
      } else {
        patchMessage(answerId, { pending: false })
      }
    } finally {
      setBusy(false)
    }
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void send(draft)
  }

  const lastAssistant = [...messages].reverse().find((message) => message.role === 'assistant')
  const usingAi = lastAssistant?.source === 'ai'

  return createPortal(
    <div className="phase-assistant-root">
      {open && (
        <section
          ref={panelRef}
          id={panelId}
          className="phase-assistant-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
        >
          <header className="phase-assistant-header">
            <span className="phase-assistant-avatar" aria-hidden="true">
              <Bot size={20} />
            </span>
            <span>
              <strong id={titleId}>راهنمای هوشمند استودیو</strong>
              <small>
                <i /> {busy ? 'در حال پاسخ‌گویی...' : usingAi ? 'متصل به دستیار هوشمند' : 'پاسخ‌گوی هوشمند استودیو'}
              </small>
            </span>
            <button type="button" aria-label="بستن گفت‌وگو" onClick={() => setOpen(false)}>
              <X size={18} />
            </button>
          </header>
          <div className="phase-assistant-messages" ref={listRef} aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className={`phase-chat-bubble ${message.role}`}>
                <p>{message.pending && !message.text ? 'در حال آماده‌سازی پاسخ...' : message.text}</p>
                {message.links && message.links.length > 0 && (
                  <div className="phase-chat-links">
                    {message.links.map((link) => (
                      <a href={link.href} key={`${message.id}-${link.href}`}>
                        {link.label} <ArrowUpLeft size={13} />
                      </a>
                    ))}
                  </div>
                )}
              </article>
            ))}
            {messages.length === 1 && (
              <div className="phase-quick-questions">
                {quickQuestions.map((question) => (
                  <button key={question} type="button" disabled={busy} onClick={() => void send(question)}>
                    {question}
                  </button>
                ))}
              </div>
            )}
          </div>
          <form className="phase-assistant-form" onSubmit={onSubmit}>
            <input
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="سؤال خود را بنویسید..."
              aria-label="متن پیام"
            />
            <button type="submit" disabled={!draft.trim() || busy} aria-label="ارسال پیام">
              <Send size={17} />
            </button>
          </form>
          <div className="phase-assistant-disclaimer">
            <Sparkles size={12} />
            {usingAi
              ? 'پاسخ‌ها توسط هوش مصنوعی و بر اساس اطلاعات خدمات، تعرفه‌ها و سفارش‌های شما تولید می‌شوند و ممکن است خطا داشته باشند.'
              : 'پاسخ‌ها بر پایه قواعد داخلی استودیو و اطلاعات کاتالوگ ساخته می‌شوند؛ برای جزئیات با استودیو تماس بگیرید.'}
          </div>
        </section>
      )}
      <button
        className={`phase-assistant-launcher ${open ? 'is-open' : ''}`}
        type="button"
        aria-label={open ? 'بستن راهنمای هوشمند' : 'گفت‌وگو با راهنمای هوشمند'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? (
          <X size={22} />
        ) : (
          <>
            <MessageCircle size={21} />
            <span>راهنمای آنلاین</span>
          </>
        )}
      </button>
    </div>,
    document.body,
  )
}
