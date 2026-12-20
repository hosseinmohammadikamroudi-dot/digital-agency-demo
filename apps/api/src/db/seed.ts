import { eq } from 'drizzle-orm'
import {
  DEFAULT_QUESTIONS,
  DEFAULT_SERVICES,
  PLAN_CATALOG,
  ROLE_DEFINITIONS,
  normalizeIranianMobile,
} from '@agency/shared'
import type { Database } from './client'
import { plans, rolePermissions, roles, serviceQuestions, services, users } from './schema'

export type SeedOptions = {
  adminPhone?: string
}

export type SeedSummary = {
  roles: number
  permissions: number
  servicesInserted: number
  questionsInserted: number
  plansInserted: number
  adminPhone: string | null
}

export async function seedDatabase(db: Database, options: SeedOptions = {}): Promise<SeedSummary> {
  const now = new Date()
  let permissionCount = 0

  for (const role of ROLE_DEFINITIONS) {
    await db
      .insert(roles)
      .values({ id: role.id, label: role.label, description: role.description })
      .onConflictDoUpdate({
        target: roles.id,
        set: { label: role.label, description: role.description, updatedAt: now },
      })

    await db.delete(rolePermissions).where(eq(rolePermissions.roleId, role.id))
    if (role.permissions.length > 0) {
      await db.insert(rolePermissions).values(
        role.permissions.map((permission) => ({
          roleId: role.id,
          permission,
        })),
      )
      permissionCount += role.permissions.length
    }
  }

  const insertedServices = await db
    .insert(services)
    .values(
      DEFAULT_SERVICES.map((service, index) => ({
        id: service.id,
        label: service.label,
        shortLabel: service.shortLabel,
        category: service.category,
        description: service.description,
        basePrice: service.basePrice,
        billing: service.billing,
        active: service.active,
        sortOrder: index,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: services.id })

  const insertedQuestions = await db
    .insert(serviceQuestions)
    .values(
      DEFAULT_QUESTIONS.map((question, index) => ({
        id: question.id,
        serviceId: question.serviceId,
        label: question.label,
        type: question.type,
        options: [...question.options],
        min: question.min ?? null,
        max: question.max ?? null,
        defaultValue: question.defaultValue ?? null,
        priceImpact: question.priceImpact ?? null,
        required: question.required,
        active: question.active,
        sortOrder: index,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: serviceQuestions.id })

  const insertedPlans = await db
    .insert(plans)
    .values(
      PLAN_CATALOG.map((plan, index) => ({
        slug: plan.slug,
        name: plan.name,
        english: plan.english,
        description: plan.description,
        multiplier: plan.multiplier,
        featured: plan.featured,
        bestFor: plan.bestFor,
        features: [...plan.features],
        active: true,
        sortOrder: index,
      })),
    )
    .onConflictDoNothing()
    .returning({ slug: plans.slug })

  let adminPhone: string | null = null
  if (options.adminPhone) {
    const normalized = normalizeIranianMobile(options.adminPhone)
    if (!normalized) throw new Error(`Invalid SEED_ADMIN_PHONE: ${options.adminPhone}`)
    adminPhone = normalized
    await db
      .insert(users)
      .values({
        phone: normalized,
        fullName: 'مدیر کل',
        roleId: 'super-admin',
      })
      .onConflictDoUpdate({
        target: users.phone,
        set: { roleId: 'super-admin', isActive: true, updatedAt: now },
      })
  }

  return {
    roles: ROLE_DEFINITIONS.length,
    permissions: permissionCount,
    servicesInserted: insertedServices.length,
    questionsInserted: insertedQuestions.length,
    plansInserted: insertedPlans.length,
    adminPhone,
  }
}
