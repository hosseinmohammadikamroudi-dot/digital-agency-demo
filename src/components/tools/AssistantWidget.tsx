import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpLeft, Bot, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import { getAssistantReply, quickQuestions } from './assistantRules'

type ChatMessage = {
  id: string
  role: 'assistant' | 'user'
  text: string
  href?: string
  linkLabel?: string
}

export default function AssistantWidget() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'سلام! من راهنمای نمایشی استودیو هستم. درباره خدمات، برآورد هزینه یا فرایند همکاری سؤال دارید؟',
    },
  ])
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
      inputRef.current?.focus()
    }
  }, [open, messages])

  const send = (value: string) => {
    const question = value.trim()
    if (!question) return
    const answer = getAssistantReply(question)
    setMessages((items) => [
      ...items,
      { id: `user-${Date.now()}`, role: 'user', text: question },
      { id: `answer-${Date.now()}`, role: 'assistant', ...answer },
    ])
    setDraft('')
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    send(draft)
  }

  return createPortal(
    <div className="phase-assistant-root">
      {open && (
        <section className="phase-assistant-panel" aria-label="گفت‌وگو با راهنمای استودیو">
          <header className="phase-assistant-header">
            <span className="phase-assistant-avatar">
              <Bot size={20} />
            </span>
            <span>
              <strong>راهنمای استودیو</strong>
              <small>
                <i /> پاسخ‌گوی نمایشی
              </small>
            </span>
            <button type="button" aria-label="بستن گفت‌وگو" onClick={() => setOpen(false)}>
              <X size={18} />
            </button>
          </header>
          <div className="phase-assistant-messages" ref={listRef} aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className={`phase-chat-bubble ${message.role}`}>
                <p>{message.text}</p>
                {message.href && (
                  <a href={message.href}>
                    {message.linkLabel || 'مشاهده جزئیات'} <ArrowUpLeft size={13} />
                  </a>
                )}
              </article>
            ))}
            {messages.length === 1 && (
              <div className="phase-quick-questions">
                {quickQuestions.map((question) => (
                  <button key={question} type="button" onClick={() => send(question)}>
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
            <button type="submit" disabled={!draft.trim()} aria-label="ارسال پیام">
              <Send size={17} />
            </button>
          </form>
          <div className="phase-assistant-disclaimer">
            <Sparkles size={12} /> پاسخ‌ها از قواعد نمایشی ساخته می‌شوند؛ هوش مصنوعی واقعی متصل نیست.
          </div>
        </section>
      )}
      <button
        className={`phase-assistant-launcher ${open ? 'is-open' : ''}`}
        type="button"
        aria-label={open ? 'بستن راهنمای هوشمند' : 'گفت‌وگو با راهنمای هوشمند'}
        aria-expanded={open}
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
