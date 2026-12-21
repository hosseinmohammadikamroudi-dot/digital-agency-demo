import type { OrderStatus } from '@agency/shared'

/** Maps an admin progress slider value to the matching order status. */
export function statusForProgress(progress: number): OrderStatus {
  if (progress >= 100) return 'completed'
  if (progress >= 55) return 'in_progress'
  if (progress >= 15) return 'reviewing'
  return 'submitted'
}
