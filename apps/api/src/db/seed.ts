import {
  DEFAULT_ARTICLES,
  DEFAULT_QUESTIONS,
  DEFAULT_SERVICES,
  PLAN_CATALOG,
  ROLE_DEFINITIONS,
  normalizeIranianMobile,
} from '@agency/shared'
import type { Database } from './client'
import { articles, plans, rolePermissions, roles, serviceQuestions, services, users } from './schema'

export type SeedOptions = {
  adminPhone?: string
}

export type SeedSummary = {
  roles: number
  permissions: number
  servicesInserted: number
  questionsInserted: number
  plansInserted: number
  articlesInserted: number
  adminPhone: string | null
}

export async function seedDatabase(db: Database, options: SeedOptions = {}): Promise<SeedSummary> {
  const now = new Date()
  let permissionCount = 0

  const insertedRoles = await db
    .insert(roles)
    .values(
      ROLE_DEFINITIONS.map((role) => ({
        id: role.id,
        label: role.label,
        description: role.description,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: roles.id })
  const insertedRoleIds = new Set(insertedRoles.map((role) => role.id))

  for (const role of ROLE_DEFINITIONS) {
    if (!insertedRoleIds.has(role.id)) continue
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
        tagline: service.description,
        basePrice: service.basePrice,
        billing: service.billing,
        pricingMode: service.pricingMode ?? 'legacy',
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
        optionImpacts: question.optionImpacts ?? {},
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

  const insertedArticles = await db
    .insert(articles)
    .values(
      DEFAULT_ARTICLES.map((article) => ({
        id: article.slug,
        slug: article.slug,
        title: article.title,
        category: article.category,
        status: 'published' as const,
        excerpt: article.excerpt,
        readingTime: article.readingTime,
        body: [{ heading: 'مقدمه', body: article.intro }, ...article.sections],
        views: article.views,
        publishedAt: new Date(article.publishedAt),
      })),
    )
    .onConflictDoNothing()
    .returning({ id: articles.id })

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
    articlesInserted: insertedArticles.length,
    adminPhone,
  }
}
