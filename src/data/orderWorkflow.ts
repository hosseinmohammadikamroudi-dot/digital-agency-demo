import type { DemoMilestone, DemoOrder, DemoOrderStatus } from './demoStore'

const progressByStatus: Record<DemoOrderStatus, number> = {
  submitted: 10,
  reviewing: 25,
  in_progress: 65,
  completed: 100,
}

const activeIndexByStatus: Record<DemoOrderStatus, number> = {
  submitted: 1,
  reviewing: 2,
  in_progress: 3,
  completed: 5,
}

const nextActionByStatus: Record<DemoOrderStatus, string> = {
  submitted: 'درخواست ثبت شده و در صف بررسی تیم استودیو قرار دارد.',
  reviewing: 'نیازمندی‌ها در حال بررسی هستند؛ در صورت نیاز اطلاعات تکمیلی درخواست می‌شود.',
  in_progress: 'پروژه وارد مرحله اجرا شده است؛ گزارش پیشرفت در همین پنل ثبت می‌شود.',
  completed: 'پروژه در وضعیت تحویل قرار گرفته است؛ مستندات و آموزش نهایی بررسی شوند.',
}

export function buildStatusUpdate(order: DemoOrder, status: DemoOrderStatus, nowIso: string): DemoOrder {
  const activeIndex = activeIndexByStatus[status]
  const milestones: DemoMilestone[] = order.milestones.map((stage, index) => ({
    ...stage,
    status: status === 'completed' || index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'upcoming',
  }))
  return {
    ...order,
    status,
    progress: progressByStatus[status],
    milestones,
    nextAction: nextActionByStatus[status],
    updatedAt: nowIso,
  }
}

export function statusForProgress(progress: number): DemoOrderStatus {
  if (progress >= 100) return 'completed'
  if (progress >= 55) return 'in_progress'
  if (progress >= 15) return 'reviewing'
  return 'submitted'
}

export function buildProgressUpdate(order: DemoOrder, progress: number, nowIso: string): DemoOrder {
  const clamped = Math.min(100, Math.max(0, Math.round(progress)))
  const status = statusForProgress(clamped)
  const updated = buildStatusUpdate(order, status, nowIso)
  return { ...updated, progress: clamped }
}
