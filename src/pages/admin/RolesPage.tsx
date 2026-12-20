import { useState } from 'react'
import { ChevronDown, LockKeyhole, ShieldCheck } from 'lucide-react'
import { adminPermissionLabels, saveAdminRoles, type AdminRole } from '../../data/adminStore'
import { PageHeading } from './AdminUi'

export default function RolesPage({ roles, setRoles }: { roles: AdminRole[]; setRoles: (value: AdminRole[]) => void }) {
  const [expanded, setExpanded] = useState<string | null>('super-admin')
  const permissionKeys = Object.keys(adminPermissionLabels)

  const togglePermission = (role: AdminRole, permission: string) => {
    const permissions = role.permissions.includes(permission)
      ? role.permissions.filter((item) => item !== permission)
      : [...role.permissions, permission]
    const next = roles.map((item) => (item.id === role.id ? { ...item, permissions } : item))
    setRoles(next)
    saveAdminRoles(next)
  }

  return (
    <>
      <PageHeading
        eyebrow="ACCESS CONTROL"
        title="نقش‌ها و دسترسی‌ها"
        description="ماتریس دسترسی پیشنهادی برای تیم آژانس؛ تغییرات فقط برای نمایش در نسخه فعلی ذخیره می‌شوند."
      />
      <div className="admin-role-list">
        {roles.map((role) => (
          <section className="portal-card admin-role-card" key={role.id}>
            <button className="admin-role-heading" onClick={() => setExpanded(expanded === role.id ? null : role.id)}>
              <span className="portal-order-icon">
                <ShieldCheck size={18} />
              </span>
              <span>
                <strong>{role.label}</strong>
                <small>{role.description}</small>
              </span>
              <b>{role.permissions.length.toLocaleString('fa-IR')} دسترسی</b>
              <ChevronDown className={expanded === role.id ? 'rotated' : ''} size={17} />
            </button>
            {expanded === role.id && (
              <div className="admin-permission-grid">
                {permissionKeys.map((permission) => (
                  <label key={permission}>
                    <input
                      type="checkbox"
                      checked={role.permissions.includes(permission)}
                      onChange={() => togglePermission(role, permission)}
                    />
                    {adminPermissionLabels[permission]}
                  </label>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
      <div className="admin-note">
        <LockKeyhole size={17} />
        <span>
          این ماتریس صرفاً برای نمایش قابلیت RBAC است. چون احراز هویت و بک‌اند واقعی نداریم، دسترسی‌ها از نظر امنیتی
          اعمال نمی‌شوند.
        </span>
      </div>
    </>
  )
}
