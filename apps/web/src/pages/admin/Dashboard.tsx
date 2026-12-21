import {
  Activity,
  ArrowUpLeft,
  BarChart3,
  BriefcaseBusiness,
  ClipboardList,
  Gauge,
  Plus,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { formatDate, formatMoney, getOrderStatusLabel, getPaidTotal, type PortalOrder } from '../../data/portalOrder'
import { EmptyPanel, PageHeading } from './AdminUi'
import { statusClass, statusOptions } from './adminUiHelpers'

export default function Dashboard({ orders }: { orders: PortalOrder[] }) {
  const totalPaid = orders.reduce((sum, order) => sum + getPaidTotal(order), 0)
  const pipeline = orders.reduce((sum, order) => sum + order.total, 0)
  const active = orders.filter((order) => order.status === 'in_progress').length
  const pending = orders.filter((order) => order.status === 'submitted' || order.status === 'reviewing').length
  const metrics = [
    {
      label: 'کل درخواست‌ها',
      value: orders.length.toLocaleString('fa-IR'),
      note: 'سفارش‌های ثبت‌شده در سرور',
      icon: ClipboardList,
      tone: 'blue',
    },
    {
      label: 'پروژه‌های فعال',
      value: active.toLocaleString('fa-IR'),
      note: 'در مرحله اجرا',
      icon: BriefcaseBusiness,
      tone: 'violet',
    },
    {
      label: 'در انتظار بررسی',
      value: pending.toLocaleString('fa-IR'),
      note: 'ثبت‌شده یا در حال بررسی',
      icon: Activity,
      tone: 'amber',
    },
    {
      label: 'پرداخت ثبت‌شده',
      value: formatMoney(totalPaid),
      note: `از ${formatMoney(pipeline)} ارزش سفارش‌ها`,
      icon: Wallet,
      tone: 'green',
    },
  ]
  const stages = statusOptions.map((item) => ({
    ...item,
    count: orders.filter((order) => order.status === item.value).length,
  }))

  return (
    <>
      <PageHeading
        eyebrow="OVERVIEW / CONTROL CENTER"
        title="داشبورد مدیریت"
        description="نمای کلی از سفارش‌ها، پروژه‌ها و وضعیت مالی ثبت‌شده در سرور."
        action={
          <a className="button button-primary" href="/admin/orders">
            <Plus size={16} /> مدیریت سفارش‌ها
          </a>
        }
      />
      <div className="portal-stats-grid admin-metrics">
        {metrics.map((metric) => {
          const Icon = metric.icon
          return (
            <article className="portal-stat admin-stat" key={metric.label}>
              <span className={`portal-stat-icon ${metric.tone}`}>
                <Icon size={18} />
              </span>
              <small>{metric.label}</small>
              <strong>{metric.value}</strong>
              <span>{metric.note}</span>
            </article>
          )
        })}
      </div>
      <div className="admin-dashboard-grid">
        <section className="portal-card admin-card">
          <div className="portal-card-heading">
            <div>
              <h3>وضعیت سفارش‌ها</h3>
              <p>توزیع سفارش‌های فعلی بر اساس مرحله همکاری</p>
            </div>
            <BarChart3 size={19} />
          </div>
          <div className="admin-stage-list">
            {stages.map((stage) => (
              <div className="admin-stage-row" key={stage.value}>
                <div>
                  <span className={`admin-stage-dot ${stage.value}`} />
                  <strong>{stage.label}</strong>
                </div>
                <div className="admin-stage-track">
                  <span style={{ width: `${orders.length ? (stage.count / orders.length) * 100 : 0}%` }} />
                </div>
                <b>{stage.count.toLocaleString('fa-IR')}</b>
              </div>
            ))}
          </div>
          <div className="admin-chart-foot">
            <span>کل سفارش‌ها</span>
            <strong>{orders.length.toLocaleString('fa-IR')}</strong>
          </div>
        </section>
        <section className="portal-card admin-card">
          <div className="portal-card-heading">
            <div>
              <h3>خلاصه عملکرد</h3>
              <p>اعداد از سفارش‌ها و پرداخت‌های ثبت‌شده در سرور محاسبه می‌شوند.</p>
            </div>
            <Gauge size={19} />
          </div>
          <div className="admin-mini-kpi">
            <span>میانگین ارزش سفارش</span>
            <strong>{formatMoney(orders.length ? Math.round(pipeline / orders.length) : 0)}</strong>
          </div>
          <div className="admin-mini-kpi">
            <span>نرخ وصول نسبت به ارزش سفارش‌ها</span>
            <strong>{pipeline ? `${Math.round((totalPaid / pipeline) * 100).toLocaleString('fa-IR')}٪` : '۰٪'}</strong>
          </div>
          <div className="admin-mini-kpi">
            <span>سفارش‌های تحویل‌شده</span>
            <strong>{orders.filter((order) => order.status === 'completed').length.toLocaleString('fa-IR')}</strong>
          </div>
          <div className="admin-note">
            <ShieldCheck size={17} />
            <span>
              این داشبورد بر اساس سفارش‌ها و پرداخت‌های واقعی حساب‌های متصل به API محاسبه می‌شود؛ سفارش‌های آزمایشی
              می‌توانند روی اعداد اثر بگذارند.
            </span>
          </div>
        </section>
      </div>
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>آخرین سفارش‌ها</h3>
            <p>آخرین درخواست‌های ثبت‌شده توسط مشتریان</p>
          </div>
          <a className="portal-inline-link" href="/admin/orders">
            همه سفارش‌ها <ArrowUpLeft size={14} />
          </a>
        </div>
        {orders.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>کد سفارش</th>
                  <th>پروژه / مشتری</th>
                  <th>تاریخ</th>
                  <th>مبلغ</th>
                  <th>وضعیت</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id}>
                    <td>
                      <code>{order.code}</code>
                    </td>
                    <td>
                      <strong>{order.title}</strong>
                      <small>
                        {order.customer.fullName || order.business.name || 'مشتری بدون نام'}
                        {order.customer.phone ? ` · ${order.customer.phone}` : ''}
                      </small>
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>{formatMoney(order.total)}</td>
                    <td>
                      <span className={`portal-status ${statusClass(order.status)}`}>
                        {getOrderStatusLabel(order.status)}
                      </span>
                    </td>
                    <td>
                      <a className="portal-inline-link" href={`/admin/orders?selected=${order.id}`}>
                        بررسی <ArrowUpLeft size={13} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyPanel
            title="هنوز سفارشی ثبت نشده است"
            description="پس از ثبت سفارش توسط مشتری در ویزارد برآورد، سفارش‌ها در این بخش نمایش داده می‌شوند."
            action={
              <a className="button button-outline" href="/admin/orders">
                رفتن به مدیریت سفارش‌ها <ArrowUpLeft size={15} />
              </a>
            }
          />
        )}
      </section>
    </>
  )
}
