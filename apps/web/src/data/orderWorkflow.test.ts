import { describe, expect, it } from 'vitest'
import { buildProgressUpdate, buildStatusUpdate, statusForProgress } from './orderWorkflow'
import type { DemoOrder, DemoMilestone } from './demoStore'

const now = '2026-12-20T10:00:00.000Z'

const milestones: DemoMilestone[] = [
  { id: 'request', title: 'دریافت درخواست', detail: '', status: 'done', dateLabel: '' },
  { id: 'review', title: 'بررسی نیازمندی‌ها', detail: '', status: 'active', dateLabel: '' },
  { id: 'proposal', title: 'پیشنهاد نهایی', detail: '', status: 'upcoming', dateLabel: '' },
  { id: 'execution', title: 'اجرا', detail: '', status: 'upcoming', dateLabel: '' },
  { id: 'delivery', title: 'تحویل', detail: '', status: 'upcoming', dateLabel: '' },
]

function makeOrder(): DemoOrder {
  return {
    id: 'ORD-1',
    estimateId: 'EST-1',
    createdAt: '2026-12-18T10:00:00.000Z',
    updatedAt: '2026-12-18T10:00:00.000Z',
    title: 'پروژه آزمایشی',
    business: { name: 'کسب‌وکار', industry: '', audience: '', goal: '', currentSite: '', notes: '' },
    services: ['سئو'],
    lineItems: [],
    total: 1000,
    monthly: 0,
    plan: 'حرفه‌ای',
    budget: 'flexible',
    urgency: 'normal',
    status: 'submitted',
    progress: 10,
    nextAction: 'قبلی',
    milestones,
    payments: [],
    messages: [],
    files: [],
  }
}

describe('order workflow', () => {
  it('maps status updates to progress, milestones and next action', () => {
    const submitted = buildStatusUpdate(makeOrder(), 'submitted', now)
    expect(submitted.progress).toBe(10)
    expect(submitted.milestones.map((stage) => stage.status)).toEqual([
      'done',
      'active',
      'upcoming',
      'upcoming',
      'upcoming',
    ])

    const reviewing = buildStatusUpdate(makeOrder(), 'reviewing', now)
    expect(reviewing.progress).toBe(25)
    expect(reviewing.milestones.map((stage) => stage.status)).toEqual([
      'done',
      'done',
      'active',
      'upcoming',
      'upcoming',
    ])
    expect(reviewing.updatedAt).toBe(now)
    expect(reviewing.nextAction).not.toBe('قبلی')

    const inProgress = buildStatusUpdate(makeOrder(), 'in_progress', now)
    expect(inProgress.progress).toBe(65)
    expect(inProgress.milestones.map((stage) => stage.status)).toEqual(['done', 'done', 'done', 'active', 'upcoming'])

    const completed = buildStatusUpdate(makeOrder(), 'completed', now)
    expect(completed.progress).toBe(100)
    expect(completed.milestones.every((stage) => stage.status === 'done')).toBe(true)
    expect(completed.status).toBe('completed')
  })

  it('derives status from progress thresholds', () => {
    expect(statusForProgress(0)).toBe('submitted')
    expect(statusForProgress(14)).toBe('submitted')
    expect(statusForProgress(15)).toBe('reviewing')
    expect(statusForProgress(54)).toBe('reviewing')
    expect(statusForProgress(55)).toBe('in_progress')
    expect(statusForProgress(99)).toBe('in_progress')
    expect(statusForProgress(100)).toBe('completed')
  })

  it('clamps progress and keeps milestones in sync', () => {
    const high = buildProgressUpdate(makeOrder(), 120, now)
    expect(high.progress).toBe(100)
    expect(high.status).toBe('completed')
    expect(high.milestones.every((stage) => stage.status === 'done')).toBe(true)

    const low = buildProgressUpdate(makeOrder(), -10, now)
    expect(low.progress).toBe(0)
    expect(low.status).toBe('submitted')

    const mid = buildProgressUpdate(makeOrder(), 60, now)
    expect(mid.progress).toBe(60)
    expect(mid.status).toBe('in_progress')
    expect(mid.milestones[3].status).toBe('active')
  })
})
