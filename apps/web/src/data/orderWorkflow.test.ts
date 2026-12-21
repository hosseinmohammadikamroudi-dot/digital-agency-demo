import { describe, expect, it } from 'vitest'
import { statusForProgress } from './orderWorkflow'

describe('order workflow', () => {
  it('derives status from progress thresholds', () => {
    expect(statusForProgress(0)).toBe('submitted')
    expect(statusForProgress(14)).toBe('submitted')
    expect(statusForProgress(15)).toBe('reviewing')
    expect(statusForProgress(54)).toBe('reviewing')
    expect(statusForProgress(55)).toBe('in_progress')
    expect(statusForProgress(99)).toBe('in_progress')
    expect(statusForProgress(100)).toBe('completed')
  })
})
