import { describe, expect, it } from 'vitest'
import { parseSseBlock } from './client'

describe('parseSseBlock', () => {
  it('parses event, JSON data and numeric id', () => {
    const parsed = parseSseBlock('id: 42\nevent: notification\ndata: {"notification":{"id":"n1"}}')
    expect(parsed).toEqual({
      id: '42',
      event: 'notification',
      data: { notification: { id: 'n1' } },
    })
  })

  it('joins multi-line data and keeps non-JSON payload as raw text', () => {
    const parsed = parseSseBlock('event: connected\ndata: line one\ndata: line two')
    expect(parsed).toEqual({ event: 'connected', data: 'line one\nline two' })
  })

  it('defaults event name to message and ignores comments and empty blocks', () => {
    expect(parseSseBlock(': heartbeat')).toBeNull()
    expect(parseSseBlock('event: ping')).toBeNull()
    expect(parseSseBlock('data: {"ok":true}')).toEqual({ event: 'message', data: { ok: true } })
  })

  it('ignores blank id fields and trims event names', () => {
    const parsed = parseSseBlock('id:\nevent:  order_event \ndata: {"seq":3}')
    expect(parsed).toEqual({ event: 'order_event', data: { seq: 3 } })
  })
})
