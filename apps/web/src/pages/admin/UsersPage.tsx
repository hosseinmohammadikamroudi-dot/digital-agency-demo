import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw, Save, Search, ShieldCheck, UserRound, Users } from 'lucide-react'
import type { AdminUser, AdminUserUpdateInput } from '@agency/shared'
import { useAuth } from '../../auth/useAuth'
import { useAdminRoles, useAdminUsers, useUpdateAdminUser } from '../../hooks/useAdmin'
import { toApiError } from '../../lib/api/client'
import { formatDate, formatDateTime } from '../../data/portalOrder'
import { EmptyPanel, PageHeading } from './AdminUi'

type UserDraft = {
  fullName: string
  roleId: string
  isActive: boolean
}

function toDraft(user: AdminUser): UserDraft {
  return {
    fullName: user.fullName ?? '',
    roleId: user.roleId,
    isActive: user.isActive,
  }
}

function buildPatch(user: AdminUser, draft: UserDraft): AdminUserUpdateInput | null {
  const patch: AdminUserUpdateInput = {}
  const fullName = draft.fullName.trim()
  if (fullName !== (user.fullName ?? '')) patch.fullName = fullName || null
  if (draft.roleId !== user.roleId) patch.roleId = draft.roleId
  if (draft.isActive !== user.isActive) patch.isActive = draft.isActive
  return Object.keys(patch).length ? patch : null
}

const PAGE_SIZE = 20

export default function UsersPage() {
  const { user: currentUser, refreshUser } = useAuth()
  const rolesQuery = useAdminRoles()
  const updateUser = useUpdateAdminUser()

  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [page, setPage] = useState(1)
  const [drafts, setDrafts] = useState<Record<string, UserDraft>>({})
  const [savedId, setSavedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  const params = useMemo(
    () => ({
      query: query || undefined,
      role: roleFilter || undefined,
      active: activeFilter === 'all' ? undefined : activeFilter === 'active',
      page,
      pageSize: PAGE_SIZE,
    }),
    [query, roleFilter, activeFilter, page],
  )

  const usersQuery = useAdminUsers(params)
  const roles = useMemo(() => rolesQuery.data ?? [], [rolesQuery.data])
  const users = usersQuery.data?.items ?? []
  const total = usersQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(total, page * PAGE_SIZE)

  const updateDraft = (user: AdminUser, patch: Partial<UserDraft>) => {
    setSavedId(null)
    setError(null)
    setDrafts((current) => ({
      ...current,
      [user.id]: { ...(current[user.id] ?? toDraft(user)), ...patch },
    }))
  }

  const saveUser = async (user: AdminUser) => {
    const draft = drafts[user.id] ?? toDraft(user)
    const patch = buildPatch(user, draft)
    if (!patch) return
    setError(null)
    setSavedId(null)
    try {
      const { user: updated } = await updateUser.mutateAsync({ id: user.id, input: patch })
      setDrafts((current) => ({ ...current, [user.id]: toDraft(updated) }))
      if (user.id === currentUser?.id) await refreshUser()
      setSavedId(user.id)
    } catch (saveError) {
      setError(toApiError(saveError).message)
    }
  }

  const hasFilters = Boolean(search.trim() || roleFilter || activeFilter !== 'all')
  const clearFilters = () => {
    setSearch('')
    setQuery('')
    setRoleFilter('')
    setActiveFilter('all')
    setPage(1)
  }

  return (
    <>
      <PageHeading
        eyebrow="USER MANAGEMENT"
        title="مدیریت کاربران"
        description="کاربران سامانه را جست‌وجو و فیلتر کنید، نقش و وضعیت فعال‌بودن آن‌ها را تغییر دهید و دسترسی‌ها را مدیریت کنید."
      />
      {error && (
        <div className="portal-error-banner" role="alert">
          <span>{error}</span>
        </div>
      )}
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>فهرست کاربران</h3>
            <p>
              {total.toLocaleString('fa-IR')} کاربر · نمایش {from.toLocaleString('fa-IR')} تا{' '}
              {to.toLocaleString('fa-IR')}
            </p>
          </div>
          <Users size={19} />
        </div>
        <div className="admin-toolbar admin-users-toolbar">
          <label className="admin-search">
            <Search size={15} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جست‌وجوی نام، موبایل یا ایمیل..."
              aria-label="جست‌وجوی کاربران"
            />
          </label>
          <label className="admin-select-wrap">
            <ShieldCheck size={15} />
            <select
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value)
                setPage(1)
              }}
              aria-label="فیلتر نقش"
            >
              <option value="">همه نقش‌ها</option>
              {roles.map((role) => (
                <option value={role.id} key={role.id}>
                  {role.label}
                </option>
              ))}
            </select>
          </label>
          <label className="admin-select-wrap">
            <UserRound size={15} />
            <select
              value={activeFilter}
              onChange={(event) => {
                setActiveFilter(event.target.value as 'all' | 'active' | 'inactive')
                setPage(1)
              }}
              aria-label="فیلتر وضعیت"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="active">فعال</option>
              <option value="inactive">غیرفعال</option>
            </select>
          </label>
          {hasFilters && (
            <button type="button" className="button button-ghost admin-filter-clear" onClick={clearFilters}>
              پاک‌کردن فیلترها
            </button>
          )}
        </div>
        {usersQuery.isLoading ? (
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت کاربران...
          </div>
        ) : usersQuery.isError ? (
          <EmptyPanel
            title="دریافت کاربران ناموفق بود"
            description={toApiError(usersQuery.error).message}
            action={
              <button type="button" className="button button-primary" onClick={() => void usersQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            }
          />
        ) : users.length === 0 ? (
          <EmptyPanel
            title="کاربری با این مشخصات پیدا نشد"
            description={hasFilters ? 'فیلترها را تغییر دهید یا جست‌وجو را پاک کنید.' : 'هنوز کاربری ثبت نشده است.'}
            action={
              hasFilters ? (
                <button type="button" className="button button-outline" onClick={clearFilters}>
                  پاک‌کردن فیلترها
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table admin-users-table">
                <thead>
                  <tr>
                    <th>کاربر</th>
                    <th>نقش و دسترسی</th>
                    <th>وضعیت</th>
                    <th>آخرین ورود / عضویت</th>
                    <th>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const draft = drafts[user.id] ?? toDraft(user)
                    const patch = buildPatch(user, draft)
                    const pending = updateUser.isPending && updateUser.variables?.id === user.id
                    const isSelf = user.id === currentUser?.id
                    const roleMissing = !roles.some((role) => role.id === user.roleId)
                    return (
                      <tr key={user.id} className={isSelf ? 'is-self-row' : ''}>
                        <td>
                          <input
                            className="admin-user-name-input"
                            value={draft.fullName}
                            onChange={(event) => updateDraft(user, { fullName: event.target.value })}
                            aria-label={`نام کاربر ${user.phone}`}
                            placeholder="نام کامل"
                          />
                          <small>
                            <span dir="ltr">{user.phone}</span>
                            {isSelf ? ' · حساب شما' : ''}
                            {user.email ? ` · ${user.email}` : ''}
                          </small>
                        </td>
                        <td>
                          <select
                            className="admin-status-select admin-user-role-select"
                            value={draft.roleId}
                            disabled={isSelf || pending}
                            title={isSelf ? 'نمی‌توانید نقش حساب خود را تغییر دهید' : undefined}
                            onChange={(event) => updateDraft(user, { roleId: event.target.value })}
                            aria-label={`نقش کاربر ${user.phone}`}
                          >
                            {roleMissing && <option value={user.roleId}>{user.roleLabel}</option>}
                            {roles.map((role) => (
                              <option value={role.id} key={role.id}>
                                {role.label}
                              </option>
                            ))}
                          </select>
                          <small>
                            {user.permissions.length.toLocaleString('fa-IR')} دسترسی
                            {user.roleId === 'super-admin' ? ' · مدیر کل' : ''}
                          </small>
                        </td>
                        <td>
                          <div className="admin-user-active">
                            <label
                              className="admin-switch"
                              title={isSelf ? 'نمی‌توانید حساب خود را غیرفعال کنید' : 'فعال یا غیرفعال کردن حساب'}
                            >
                              <input
                                type="checkbox"
                                checked={draft.isActive}
                                disabled={isSelf || pending}
                                onChange={(event) => updateDraft(user, { isActive: event.target.checked })}
                              />
                              <span />
                            </label>
                            <small className={draft.isActive ? 'admin-positive' : ''}>
                              {draft.isActive ? 'فعال' : 'غیرفعال'}
                            </small>
                          </div>
                        </td>
                        <td>
                          <strong className="admin-user-date">
                            {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'هنوز وارد نشده'}
                          </strong>
                          <small>عضویت: {formatDate(user.createdAt)}</small>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="button button-outline admin-save-button"
                            disabled={!patch || pending}
                            onClick={() => void saveUser(user)}
                          >
                            <Save size={14} />{' '}
                            {pending ? 'در حال ذخیره...' : savedId === user.id && !patch ? 'ذخیره شد' : 'ذخیره'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="admin-pagination">
              <span>
                صفحه {page.toLocaleString('fa-IR')} از {totalPages.toLocaleString('fa-IR')}
              </span>
              <div className="admin-row-actions">
                <button
                  type="button"
                  className="button button-outline admin-table-action"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  <ChevronRight size={14} /> قبلی
                </button>
                <button
                  type="button"
                  className="button button-outline admin-table-action"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                >
                  بعدی <ChevronLeft size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
      <div className="admin-note">
        <ShieldCheck size={17} />
        <span>
          تغییر نقش بلافاصله بر دسترسی کاربر اثر می‌گذارد و غیرفعال‌کردن کاربر نشست‌های فعال او را باطل می‌کند و امکان
          ورود مجدد را از او می‌گیرد. نمی‌توانید نقش حساب خود را تغییر دهید یا حساب خود را غیرفعال کنید و حداقل یک مدیر
          کل فعال باید در سامانه باقی بماند.
        </span>
      </div>
    </>
  )
}
