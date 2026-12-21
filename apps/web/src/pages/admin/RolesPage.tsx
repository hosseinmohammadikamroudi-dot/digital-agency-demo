import { useMemo, useState, type FormEvent } from 'react'
import { ChevronDown, LockKeyhole, Plus, RefreshCw, Save, ShieldCheck, Trash2, X } from 'lucide-react'
import { PERMISSIONS, PERMISSION_LABELS, type Permission, type Role, type RoleUpdateInput } from '@agency/shared'
import { useAuth } from '../../auth/useAuth'
import { useAdminRoles, useCreateRole, useDeleteRole, useUpdateRole } from '../../hooks/useAdmin'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading } from './AdminUi'

type RoleDraft = {
  label: string
  description: string
  permissions: Permission[]
}

type CreateRoleDraft = {
  id: string
  label: string
  description: string
  permissions: Permission[]
}

const EMPTY_CREATE_DRAFT: CreateRoleDraft = {
  id: '',
  label: '',
  description: '',
  permissions: [],
}

function toDraft(role: Role): RoleDraft {
  return {
    label: role.label,
    description: role.description,
    permissions: [...role.permissions],
  }
}

function samePermissions(a: readonly Permission[], b: readonly Permission[]): boolean {
  const left = [...new Set(a)].sort().join('|')
  const right = [...new Set(b)].sort().join('|')
  return left === right
}

function buildPatch(role: Role, draft: RoleDraft): RoleUpdateInput | null {
  const patch: RoleUpdateInput = {}
  const label = draft.label.trim()
  const description = draft.description.trim()
  if (label !== role.label) patch.label = label
  if (description !== role.description) patch.description = description
  if (role.id !== 'super-admin' && !samePermissions(role.permissions, draft.permissions)) {
    patch.permissions = [...new Set(draft.permissions)]
  }
  return Object.keys(patch).length ? patch : null
}

export default function RolesPage() {
  const { hasPermission } = useAuth()
  const canManage = hasPermission('roles')
  const rolesQuery = useAdminRoles()
  const createRole = useCreateRole()
  const updateRole = useUpdateRole()
  const deleteRole = useDeleteRole()

  const [expanded, setExpanded] = useState<string | null>('super-admin')
  const [drafts, setDrafts] = useState<Record<string, RoleDraft>>({})
  const [savedId, setSavedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createDraft, setCreateDraft] = useState<CreateRoleDraft>(EMPTY_CREATE_DRAFT)

  const roles = useMemo(() => rolesQuery.data ?? [], [rolesQuery.data])

  const updateDraft = (role: Role, patch: Partial<RoleDraft>) => {
    setSavedId(null)
    setError(null)
    setDrafts((current) => ({
      ...current,
      [role.id]: { ...(current[role.id] ?? toDraft(role)), ...patch },
    }))
  }

  const togglePermission = (role: Role, permission: Permission) => {
    if (!canManage || role.id === 'super-admin') return
    const current = drafts[role.id] ?? toDraft(role)
    const permissions = current.permissions.includes(permission)
      ? current.permissions.filter((item) => item !== permission)
      : [...current.permissions, permission]
    updateDraft(role, { permissions })
  }

  const saveRole = async (role: Role) => {
    const draft = drafts[role.id] ?? toDraft(role)
    if (!draft.label.trim()) {
      setError('عنوان نقش نمی‌تواند خالی باشد.')
      return
    }
    const patch = buildPatch(role, draft)
    if (!patch) return
    setError(null)
    setSavedId(null)
    try {
      const { role: updated } = await updateRole.mutateAsync({ id: role.id, input: patch })
      setDrafts((current) => ({ ...current, [role.id]: toDraft(updated) }))
      setSavedId(role.id)
    } catch (saveError) {
      setError(toApiError(saveError).message)
    }
  }

  const removeRole = async (role: Role) => {
    if (role.system || role.userCount > 0) return
    if (!window.confirm(`نقش «${role.label}» حذف شود؟ این کار قابل بازگشت نیست.`)) return
    setError(null)
    setSavedId(null)
    try {
      await deleteRole.mutateAsync(role.id)
      setDrafts((current) => {
        const next = { ...current }
        delete next[role.id]
        return next
      })
    } catch (deleteError) {
      setError(toApiError(deleteError).message)
    }
  }

  const createNewRole = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const id = createDraft.id.trim()
    const label = createDraft.label.trim()
    const description = createDraft.description.trim()
    if (!/^[a-z][a-z0-9-]{1,39}$/.test(id)) {
      setError('شناسه نقش باید با حرف کوچک انگلیسی شروع شود و شامل حروف کوچک، عدد یا خط تیره باشد.')
      return
    }
    if (!label) {
      setError('عنوان نقش نمی‌تواند خالی باشد.')
      return
    }
    try {
      const { role } = await createRole.mutateAsync({
        id,
        label,
        description,
        permissions: [...new Set(createDraft.permissions)],
      })
      setDrafts((current) => ({ ...current, [role.id]: toDraft(role) }))
      setCreateDraft(EMPTY_CREATE_DRAFT)
      setCreateOpen(false)
      setExpanded(role.id)
      setSavedId(role.id)
    } catch (createError) {
      setError(toApiError(createError).message)
    }
  }

  const toggleCreatePermission = (permission: Permission) => {
    setCreateDraft((current) => ({
      ...current,
      permissions: current.permissions.includes(permission)
        ? current.permissions.filter((item) => item !== permission)
        : [...current.permissions, permission],
    }))
  }

  return (
    <>
      <PageHeading
        eyebrow="ACCESS CONTROL"
        title="نقش‌ها و دسترسی‌ها"
        description="نقش‌های سامانه و دسترسی‌های هر نقش را مدیریت کنید؛ تغییرات پس از ذخیره در سرور اعمال می‌شوند و بلافاصله بر دسترسی کاربران اثر می‌گذارند."
        action={
          canManage ? (
            <button
              type="button"
              className="button button-primary"
              onClick={() => {
                setCreateOpen((open) => !open)
                setError(null)
              }}
            >
              {createOpen ? <X size={15} /> : <Plus size={15} />} {createOpen ? 'بستن فرم' : 'نقش جدید'}
            </button>
          ) : undefined
        }
      />
      {error && (
        <div className="portal-error-banner" role="alert">
          <span>{error}</span>
        </div>
      )}
      {!canManage && (
        <div className="admin-note">
          <LockKeyhole size={17} />
          <span>
            نقش فعلی شما فقط اجازه مشاهده نقش‌ها را دارد. برای ویرایش یا ساخت نقش به دسترسی «نقش‌ها و دسترسی‌ها» نیاز
            است.
          </span>
        </div>
      )}
      {canManage && createOpen && (
        <section className="portal-card admin-card">
          <div className="portal-card-heading">
            <div>
              <h3>ایجاد نقش سفارشی</h3>
              <p>شناسه نقش پس از ایجاد قابل تغییر نیست و برای تخصیص به کاربران استفاده می‌شود.</p>
            </div>
            <ShieldCheck size={18} />
          </div>
          <form className="admin-editor-form" onSubmit={createNewRole}>
            <div className="admin-form-grid">
              <label>
                شناسه انگلیسی نقش
                <input
                  dir="ltr"
                  value={createDraft.id}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, id: event.target.value }))}
                  placeholder="marketing-manager"
                  required
                />
              </label>
              <label>
                عنوان نقش
                <input
                  value={createDraft.label}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, label: event.target.value }))}
                  placeholder="مدیر بازاریابی"
                  required
                />
              </label>
              <label className="admin-form-field-wide">
                توضیح نقش
                <input
                  value={createDraft.description}
                  onChange={(event) => setCreateDraft((current) => ({ ...current, description: event.target.value }))}
                  placeholder="توضیح کوتاه درباره مسئولیت این نقش"
                />
              </label>
            </div>
            <div className="admin-permission-grid admin-permission-grid-card">
              {PERMISSIONS.map((permission) => (
                <label key={permission}>
                  <input
                    type="checkbox"
                    checked={createDraft.permissions.includes(permission)}
                    onChange={() => toggleCreatePermission(permission)}
                  />
                  {PERMISSION_LABELS[permission]}
                </label>
              ))}
            </div>
            <div className="admin-editor-actions">
              <button type="submit" className="button button-primary" disabled={createRole.isPending}>
                <Plus size={15} /> {createRole.isPending ? 'در حال ایجاد...' : 'ایجاد نقش'}
              </button>
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setCreateOpen(false)
                  setCreateDraft(EMPTY_CREATE_DRAFT)
                  setError(null)
                }}
                disabled={createRole.isPending}
              >
                انصراف
              </button>
            </div>
          </form>
        </section>
      )}
      {rolesQuery.isLoading ? (
        <section className="portal-card admin-card">
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت نقش‌ها...
          </div>
        </section>
      ) : rolesQuery.isError ? (
        <section className="portal-card admin-card">
          <EmptyPanel
            title="دریافت نقش‌ها ناموفق بود"
            description={toApiError(rolesQuery.error).message}
            action={
              <button type="button" className="button button-primary" onClick={() => void rolesQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            }
          />
        </section>
      ) : (
        <div className="admin-role-list">
          {roles.map((role) => {
            const draft = drafts[role.id] ?? toDraft(role)
            const patch = buildPatch(role, draft)
            const pending = updateRole.isPending && updateRole.variables?.id === role.id
            const deleting = deleteRole.isPending && deleteRole.variables === role.id
            const lockedSuperAdmin = role.id === 'super-admin'
            return (
              <section className="portal-card admin-role-card" key={role.id}>
                <button
                  type="button"
                  className="admin-role-heading"
                  onClick={() => setExpanded(expanded === role.id ? null : role.id)}
                  aria-expanded={expanded === role.id}
                >
                  <span className="portal-order-icon">
                    <ShieldCheck size={18} />
                  </span>
                  <span>
                    <strong>
                      {role.label}
                      {role.system && <em className="admin-role-badge">پیش‌فرض</em>}
                    </strong>
                    <small>{role.description || 'بدون توضیح'}</small>
                  </span>
                  <b>
                    {role.permissions.length.toLocaleString('fa-IR')} دسترسی · {role.userCount.toLocaleString('fa-IR')}{' '}
                    کاربر
                  </b>
                  <ChevronDown className={expanded === role.id ? 'rotated' : ''} size={17} />
                </button>
                {expanded === role.id && (
                  <div className="admin-role-body">
                    <div className="admin-role-edit-fields">
                      <label>
                        عنوان نقش
                        <input
                          value={draft.label}
                          disabled={!canManage}
                          onChange={(event) => updateDraft(role, { label: event.target.value })}
                          aria-label={`عنوان نقش ${role.id}`}
                        />
                      </label>
                      <label>
                        توضیح نقش
                        <input
                          value={draft.description}
                          disabled={!canManage}
                          onChange={(event) => updateDraft(role, { description: event.target.value })}
                          aria-label={`توضیح نقش ${role.id}`}
                        />
                      </label>
                    </div>
                    {lockedSuperAdmin && (
                      <p className="admin-inline-note">
                        دسترسی‌های نقش مدیر کل قابل محدود کردن نیست و همیشه همه بخش‌ها را در اختیار دارد.
                      </p>
                    )}
                    <div className="admin-permission-grid">
                      {PERMISSIONS.map((permission) => (
                        <label key={permission}>
                          <input
                            type="checkbox"
                            checked={lockedSuperAdmin || draft.permissions.includes(permission)}
                            disabled={!canManage || lockedSuperAdmin}
                            onChange={() => togglePermission(role, permission)}
                          />
                          {PERMISSION_LABELS[permission]}
                        </label>
                      ))}
                    </div>
                    <div className="admin-role-actions">
                      <span className="admin-role-status">
                        <code>{role.id}</code>
                        {savedId === role.id && !patch ? ' · تغییرات ذخیره شد' : ''}
                      </span>
                      {canManage && (
                        <div className="admin-row-actions">
                          {!role.system && (
                            <button
                              type="button"
                              className="button admin-row-delete"
                              disabled={deleting || role.userCount > 0}
                              onClick={() => void removeRole(role)}
                              title={
                                role.userCount > 0
                                  ? 'این نقش به کاربران اختصاص داده شده و قابل حذف نیست'
                                  : 'حذف نقش سفارشی'
                              }
                            >
                              <Trash2 size={14} /> {deleting ? '...' : role.userCount > 0 ? 'در استفاده' : 'حذف نقش'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="button button-primary admin-save-button"
                            disabled={!patch || pending}
                            onClick={() => void saveRole(role)}
                          >
                            <Save size={15} />{' '}
                            {pending ? 'در حال ذخیره...' : savedId === role.id && !patch ? 'ذخیره شد' : 'ذخیره نقش'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}
      <div className="admin-note">
        <LockKeyhole size={17} />
        <span>
          دسترسی‌ها سمت سرور و در هر درخواست بررسی می‌شوند؛ تغییر نقش کاربران یا دسترسی‌های نقش، در همان نشست نیز اعمال
          می‌شود. نقش‌های پیش‌فرض سامانه قابل حذف نیستند، نقش دارای کاربر حذف نمی‌شود و حداقل یک مدیر کل فعال باید باقی
          بماند.
        </span>
      </div>
    </>
  )
}
