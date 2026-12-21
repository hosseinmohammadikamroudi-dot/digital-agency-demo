import { DEFAULT_ARTICLES, DEFAULT_SERVICES } from '@agency/shared'
import { eq } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { seedDatabase } from '../db/seed'
import { articles, roles, services } from '../db/schema'
import { TEST_ADMIN_PHONE, authHeader, createTestApp, login, resetTestState } from '../test/helpers'

let app: FastifyInstance

beforeAll(async () => {
  app = await createTestApp()
})

afterAll(async () => {
  await app.close()
})

beforeEach(async () => {
  await resetTestState(app)
})

async function adminToken(): Promise<string> {
  const admin = await login(app, TEST_ADMIN_PHONE)
  return admin.token
}

async function createUserWithRole(
  admin: string,
  phone: string,
  roleId: string,
): Promise<{ token: string; id: string }> {
  const user = await login(app, phone)
  const response = await app.inject({
    method: 'PATCH',
    url: `/api/v1/admin/users/${user.user.id}`,
    headers: authHeader(admin),
    payload: { roleId },
  })
  expect(response.statusCode).toBe(200)
  return { token: user.token, id: user.user.id }
}

describe('public and admin articles', () => {
  it('lists seeded published articles and increments views on detail', async () => {
    const list = await app.inject({ method: 'GET', url: '/api/v1/articles' })
    expect(list.statusCode).toBe(200)
    const items = list.json().items as { slug: string; status: string }[]
    expect(items).toHaveLength(DEFAULT_ARTICLES.length)
    expect(items.every((item) => item.status === 'published')).toBe(true)
    expect(items[0].slug).toBe('website-cost-guide')

    const detail = await app.inject({ method: 'GET', url: '/api/v1/articles/website-cost-guide' })
    expect(detail.statusCode).toBe(200)
    expect(detail.json().article.views).toBe(DEFAULT_ARTICLES[0].views + 1)
    expect(detail.json().article.body[0]).toMatchObject({ heading: 'مقدمه' })

    const again = await app.inject({ method: 'GET', url: '/api/v1/articles/website-cost-guide' })
    expect(again.json().article.views).toBe(DEFAULT_ARTICLES[0].views + 2)

    const missing = await app.inject({ method: 'GET', url: '/api/v1/articles/not-found' })
    expect(missing.statusCode).toBe(404)
  })

  it('manages drafts and published articles behind the content permission', async () => {
    const admin = await adminToken()
    const create = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/articles',
      headers: authHeader(admin),
      payload: {
        title: 'راهنمای انتشار محتوا',
        slug: 'publishing-guide',
        category: 'مدیریت محتوا',
        excerpt: 'خلاصه مقاله آزمایشی',
        readingTime: '۳ دقیقه',
        body: [{ heading: 'مقدمه', body: 'متن آزمایشی مقاله.' }],
      },
    })
    expect(create.statusCode).toBe(201)
    const article = create.json().article
    expect(article.status).toBe('draft')
    expect(article.publishedAt).toBeNull()

    const publicBefore = await app.inject({ method: 'GET', url: '/api/v1/articles' })
    expect(publicBefore.json().items.some((item: { slug: string }) => item.slug === 'publishing-guide')).toBe(false)

    const duplicateSlug = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/articles',
      headers: authHeader(admin),
      payload: { title: 'تکراری', slug: 'publishing-guide', category: 'مدیریت محتوا' },
    })
    expect(duplicateSlug.statusCode).toBe(409)
    expect(duplicateSlug.json().error.code).toBe('article_slug_taken')

    const publish = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/articles/${article.id}`,
      headers: authHeader(admin),
      payload: { status: 'published' },
    })
    expect(publish.statusCode).toBe(200)
    expect(publish.json().article.publishedAt).toBeTruthy()

    const publicAfter = await app.inject({ method: 'GET', url: '/api/v1/articles?category=مدیریت محتوا' })
    expect(publicAfter.statusCode).toBe(200)
    expect(publicAfter.json().items).toHaveLength(1)
    expect(publicAfter.json().items[0].slug).toBe('publishing-guide')

    const detail = await app.inject({ method: 'GET', url: '/api/v1/articles/publishing-guide' })
    expect(detail.statusCode).toBe(200)

    const remove = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/articles/${article.id}`,
      headers: authHeader(admin),
    })
    expect(remove.statusCode).toBe(200)
    expect(remove.json().ok).toBe(true)
  })

  it('enforces content permissions and hides admin endpoints from customers', async () => {
    const admin = await adminToken()
    const customer = await login(app, '09121230010')
    const contentManager = await createUserWithRole(admin, '09121230011', 'content-manager')

    const adminListAsCustomer = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/articles',
      headers: authHeader(customer.token),
    })
    expect(adminListAsCustomer.statusCode).toBe(403)

    const adminListAsManager = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/articles',
      headers: authHeader(contentManager.token),
    })
    expect(adminListAsManager.statusCode).toBe(200)

    const createAsManager = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/articles',
      headers: authHeader(contentManager.token),
      payload: { title: 'مقاله مدیر محتوا', category: 'محتوا' },
    })
    expect(createAsManager.statusCode).toBe(201)

    const usersAsManager = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/users',
      headers: authHeader(contentManager.token),
    })
    expect(usersAsManager.statusCode).toBe(403)

    const unauthorized = await app.inject({ method: 'GET', url: '/api/v1/admin/articles' })
    expect(unauthorized.statusCode).toBe(401)
  })
})

describe('admin catalog and pricing', () => {
  it('returns the full catalog to admins and restricts mutations by permission', async () => {
    const admin = await adminToken()
    const customer = await login(app, '09121230020')
    const salesManager = await createUserWithRole(admin, '09121230021', 'sales-manager')

    const customerCatalog = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/catalog',
      headers: authHeader(customer.token),
    })
    expect(customerCatalog.statusCode).toBe(403)

    const catalog = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/catalog',
      headers: authHeader(salesManager.token),
    })
    expect(catalog.statusCode).toBe(200)
    const body = catalog.json()
    expect(body.services).toHaveLength(DEFAULT_SERVICES.length)
    expect(body.plans).toHaveLength(3)
    expect(body.questions.length).toBeGreaterThan(0)

    const serviceAsSales = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/services/web-design',
      headers: authHeader(salesManager.token),
      payload: { label: 'تغییر غیرمجاز' },
    })
    expect(serviceAsSales.statusCode).toBe(403)

    const planAsSales = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/plans/essential',
      headers: authHeader(salesManager.token),
      payload: { name: 'پایه اقتصادی' },
    })
    expect(planAsSales.statusCode).toBe(200)
    expect(planAsSales.json().plan.name).toBe('پایه اقتصادی')

    const questionAsSales = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/questions',
      headers: authHeader(salesManager.token),
      payload: { serviceId: 'web-design', label: 'پرسش', type: 'text' },
    })
    expect(questionAsSales.statusCode).toBe(403)
  })

  it('updates service details and hides inactive services from the public catalog and quotes', async () => {
    const admin = await adminToken()
    const update = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/services/training',
      headers: authHeader(admin),
      payload: { label: 'آموزش تخصصی تیم', active: false },
    })
    expect(update.statusCode).toBe(200)
    expect(update.json().service).toMatchObject({ id: 'training', label: 'آموزش تخصصی تیم', active: false })

    const publicServices = await app.inject({ method: 'GET', url: '/api/v1/catalog/services' })
    expect(publicServices.json().items.some((item: { id: string }) => item.id === 'training')).toBe(false)

    const quote = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: { selected: ['training'], plan: 'professional' },
    })
    expect(quote.statusCode).toBe(400)
    expect(quote.json().error.code).toBe('service_unavailable')

    const empty = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/services/web-design',
      headers: authHeader(admin),
      payload: {},
    })
    expect(empty.statusCode).toBe(400)
  })

  it('uses edited base prices and plan multipliers in quote calculations', async () => {
    const admin = await adminToken()
    const priceUpdate = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/services/seo/pricing',
      headers: authHeader(admin),
      payload: { basePrice: 7_000_000 },
    })
    expect(priceUpdate.statusCode).toBe(200)
    expect(priceUpdate.json().service.basePrice).toBe(7_000_000)

    const planUpdate = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/plans/professional',
      headers: authHeader(admin),
      payload: { name: 'حرفه‌ای پلاس', multiplier: 1.2 },
    })
    expect(planUpdate.statusCode).toBe(200)

    const featured = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/plans/essential',
      headers: authHeader(admin),
      payload: { featured: true },
    })
    expect(featured.statusCode).toBe(200)

    const publicPlans = await app.inject({ method: 'GET', url: '/api/v1/catalog/plans' })
    const plans = publicPlans.json().items as { slug: string; name: string; featured: boolean }[]
    expect(plans.find((plan) => plan.slug === 'professional')).toMatchObject({ name: 'حرفه‌ای پلاس', featured: false })
    expect(plans.find((plan) => plan.slug === 'essential')?.featured).toBe(true)

    const quote = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: { selected: ['seo'], answers: {}, selectedExtras: [], plan: 'professional' },
    })
    expect(quote.statusCode).toBe(200)
    expect(quote.json().quote).toMatchObject({
      planLabel: 'حرفه‌ای پلاس',
      planMultiplier: 1.2,
      serviceTotal: 7_000_000,
      total: 8_400_000,
      monthly: 8_400_000,
    })

    const estimate = await app.inject({
      method: 'POST',
      url: '/api/v1/estimates',
      headers: authHeader(admin),
      payload: { selected: ['seo'], answers: {}, plan: 'professional' },
    })
    expect(estimate.statusCode).toBe(201)
    expect(estimate.json().estimate).toMatchObject({ planLabel: 'حرفه‌ای پلاس', total: 8_400_000 })
  })

  it('prevents disabling the last active plan', async () => {
    const admin = await adminToken()
    for (const slug of ['essential', 'professional']) {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/catalog/plans/${slug}`,
        headers: authHeader(admin),
        payload: { active: false },
      })
      expect(response.statusCode).toBe(200)
    }
    const last = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/plans/enterprise',
      headers: authHeader(admin),
      payload: { active: false },
    })
    expect(last.statusCode).toBe(400)
    expect(last.json().error.code).toBe('last_active_plan')
  })

  it('creates, edits and deletes custom wizard questions and protects defaults', async () => {
    const admin = await adminToken()
    const create = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/questions',
      headers: authHeader(admin),
      payload: {
        serviceId: 'web-design',
        label: 'تعداد فرم‌های سفارشی',
        type: 'number',
        min: 0,
        max: 20,
        defaultValue: 0,
        priceImpact: 500_000,
        required: false,
        active: true,
      },
    })
    expect(create.statusCode).toBe(201)
    const question = create.json().question
    expect(question.id).toMatch(/^custom-/)

    const publicQuestions = await app.inject({ method: 'GET', url: '/api/v1/catalog/questions?service=web-design' })
    expect(publicQuestions.json().items.some((item: { id: string }) => item.id === question.id)).toBe(true)

    const quote = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: {
        selected: ['web-design'],
        answers: {
          'web-design': {
            pageCount: 5,
            complexity: 'پایه',
            roles: 'فقط مدیر',
            [question.id]: 3,
          },
        },
        selectedExtras: [],
        plan: 'professional',
      },
    })
    expect(quote.statusCode).toBe(200)
    expect(quote.json().quote.total).toBe(19_500_000)

    const deactivate = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/catalog/questions/${question.id}`,
      headers: authHeader(admin),
      payload: { active: false, label: 'پرسش غیرفعال' },
    })
    expect(deactivate.statusCode).toBe(200)
    expect(deactivate.json().question).toMatchObject({ active: false, label: 'پرسش غیرفعال' })

    const quoteAfter = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: {
        selected: ['web-design'],
        answers: { 'web-design': { pageCount: 5, complexity: 'پایه', roles: 'فقط مدیر' } },
        selectedExtras: [],
        plan: 'professional',
      },
    })
    expect(quoteAfter.json().quote.total).toBe(18_000_000)

    const invalid = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/questions',
      headers: authHeader(admin),
      payload: { serviceId: 'seo', label: 'بدون گزینه', type: 'select' },
    })
    expect(invalid.statusCode).toBe(400)
    expect(invalid.json().error.code).toBe('question_options_required')

    const removeDefault = await app.inject({
      method: 'DELETE',
      url: '/api/v1/admin/catalog/questions/pageCount',
      headers: authHeader(admin),
    })
    expect(removeDefault.statusCode).toBe(400)
    expect(removeDefault.json().error.code).toBe('default_question_locked')

    const remove = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/catalog/questions/${question.id}`,
      headers: authHeader(admin),
    })
    expect(remove.statusCode).toBe(200)
  })
})

describe('roles, permissions and user management', () => {
  it('creates custom roles, updates permissions and applies RBAC immediately', async () => {
    const admin = await adminToken()
    const create = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/roles',
      headers: authHeader(admin),
      payload: { id: 'editor', label: 'ویرایشگر', description: 'تولید محتوا', permissions: ['dashboard', 'content'] },
    })
    expect(create.statusCode).toBe(201)
    expect(create.json().role).toMatchObject({
      id: 'editor',
      label: 'ویرایشگر',
      permissions: ['dashboard', 'content'],
      system: false,
      userCount: 0,
    })

    const duplicate = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/roles',
      headers: authHeader(admin),
      payload: { id: 'editor', label: 'تکراری' },
    })
    expect(duplicate.statusCode).toBe(409)
    expect(duplicate.json().error.code).toBe('role_exists')

    const user = await createUserWithRole(admin, '09121230030', 'editor')
    const allowed = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/articles',
      headers: authHeader(user.token),
    })
    expect(allowed.statusCode).toBe(200)

    const update = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/roles/editor',
      headers: authHeader(admin),
      payload: { label: 'ویرایشگر ارشد', permissions: ['dashboard'] },
    })
    expect(update.statusCode).toBe(200)
    expect(update.json().role).toMatchObject({ label: 'ویرایشگر ارشد', permissions: ['dashboard'], userCount: 1 })

    const denied = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/articles',
      headers: authHeader(user.token),
    })
    expect(denied.statusCode).toBe(403)

    const deleteInUse = await app.inject({
      method: 'DELETE',
      url: '/api/v1/admin/roles/editor',
      headers: authHeader(admin),
    })
    expect(deleteInUse.statusCode).toBe(409)
    expect(deleteInUse.json().error.code).toBe('role_in_use')

    const deleteSystem = await app.inject({
      method: 'DELETE',
      url: '/api/v1/admin/roles/content-manager',
      headers: authHeader(admin),
    })
    expect(deleteSystem.statusCode).toBe(400)
    expect(deleteSystem.json().error.code).toBe('role_system_locked')

    const restrictSuperAdmin = await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/roles/super-admin',
      headers: authHeader(admin),
      payload: { permissions: ['dashboard'] },
    })
    expect(restrictSuperAdmin.statusCode).toBe(400)
    expect(restrictSuperAdmin.json().error.code).toBe('super_admin_permissions_locked')

    const unassign = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${user.id}`,
      headers: authHeader(admin),
      payload: { roleId: 'customer' },
    })
    expect(unassign.statusCode).toBe(200)

    const remove = await app.inject({
      method: 'DELETE',
      url: '/api/v1/admin/roles/editor',
      headers: authHeader(admin),
    })
    expect(remove.statusCode).toBe(200)
  })

  it('lists, filters and updates users with safety guards', async () => {
    const admin = await adminToken()
    const customer = await login(app, '09121230040')

    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/users',
      headers: authHeader(admin),
    })
    expect(list.statusCode).toBe(200)
    expect(list.json()).toMatchObject({ total: 2, page: 1, pageSize: 20 })

    const search = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/users?query=09121230040',
      headers: authHeader(admin),
    })
    expect(search.json().items).toHaveLength(1)
    expect(search.json().items[0].phone).toBe('09121230040')

    const byRole = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/users?role=super-admin',
      headers: authHeader(admin),
    })
    expect(byRole.json().items).toHaveLength(1)

    const update = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${customer.user.id}`,
      headers: authHeader(admin),
      payload: { fullName: 'مشتری آزمایشی', isActive: false },
    })
    expect(update.statusCode).toBe(200)
    expect(update.json().user).toMatchObject({ fullName: 'مشتری آزمایشی', isActive: false })

    const afterDeactivate = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: authHeader(customer.token),
    })
    expect(afterDeactivate.statusCode).toBe(401)

    const inactiveList = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/users?active=false',
      headers: authHeader(admin),
    })
    expect(inactiveList.json().items).toHaveLength(1)

    const reactivate = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${customer.user.id}`,
      headers: authHeader(admin),
      payload: { isActive: true },
    })
    expect(reactivate.statusCode).toBe(200)
    const relogin = await login(app, '09121230040')
    expect(relogin.user.roleId).toBe('customer')

    const self = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: authHeader(admin),
    })
    const adminId = self.json().user.id as string
    const selfDeactivate = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${adminId}`,
      headers: authHeader(admin),
      payload: { isActive: false },
    })
    expect(selfDeactivate.statusCode).toBe(400)
    expect(selfDeactivate.json().error.code).toBe('cannot_deactivate_self')

    const selfRole = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${adminId}`,
      headers: authHeader(admin),
      payload: { roleId: 'customer' },
    })
    expect(selfRole.statusCode).toBe(400)
    expect(selfRole.json().error.code).toBe('cannot_change_own_role')
  })

  it('protects the last active super admin and enforces the users permission', async () => {
    const admin = await adminToken()
    const adminMe = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: authHeader(admin) })
    const adminId = adminMe.json().user.id as string

    const role = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/roles',
      headers: authHeader(admin),
      payload: { id: 'user-manager', label: 'مدیر کاربران', permissions: ['users'] },
    })
    expect(role.statusCode).toBe(201)

    const manager = await createUserWithRole(admin, '09121230050', 'user-manager')
    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/users',
      headers: authHeader(manager.token),
    })
    expect(list.statusCode).toBe(200)

    const roles = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/roles',
      headers: authHeader(manager.token),
    })
    expect(roles.statusCode).toBe(200)

    const deactivateLast = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${adminId}`,
      headers: authHeader(manager.token),
      payload: { isActive: false },
    })
    expect(deactivateLast.statusCode).toBe(400)
    expect(deactivateLast.json().error.code).toBe('last_super_admin')

    const demoteLast = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${adminId}`,
      headers: authHeader(manager.token),
      payload: { roleId: 'customer' },
    })
    expect(demoteLast.statusCode).toBe(400)
    expect(demoteLast.json().error.code).toBe('last_super_admin')

    const createRoleAsManager = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/roles',
      headers: authHeader(manager.token),
      payload: { id: 'other-role', label: 'دیگر' },
    })
    expect(createRoleAsManager.statusCode).toBe(403)
  })
})

describe('idempotent seeding', () => {
  it('preserves admin-edited roles, catalog and articles on rerun', async () => {
    const admin = await adminToken()
    await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/roles/content-manager',
      headers: authHeader(admin),
      payload: { label: 'مدیر محتوای سفارشی', permissions: ['dashboard'] },
    })
    await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/services/web-design/pricing',
      headers: authHeader(admin),
      payload: { basePrice: 21_000_000 },
    })
    await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/articles/website-cost-guide',
      headers: authHeader(admin),
      payload: { title: 'عنوان ویرایش‌شده' },
    })

    const summary = await seedDatabase(app.deps.db, { adminPhone: TEST_ADMIN_PHONE })
    expect(summary).toMatchObject({
      servicesInserted: 0,
      questionsInserted: 0,
      plansInserted: 0,
      articlesInserted: 0,
    })

    const [roleRow] = await app.deps.db.select().from(roles).where(eq(roles.id, 'content-manager'))
    expect(roleRow?.label).toBe('مدیر محتوای سفارشی')
    const [serviceRow] = await app.deps.db.select().from(services).where(eq(services.id, 'web-design'))
    expect(Number(serviceRow?.basePrice)).toBe(21_000_000)
    const [articleRow] = await app.deps.db.select().from(articles).where(eq(articles.id, 'website-cost-guide'))
    expect(articleRow?.title).toBe('عنوان ویرایش‌شده')
  })
})
