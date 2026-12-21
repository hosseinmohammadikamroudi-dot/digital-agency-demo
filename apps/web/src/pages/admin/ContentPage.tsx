import { useState, type FormEvent } from 'react'
import { BookOpen, FileText, Plus } from 'lucide-react'
import { saveAdminArticles, type AdminArticle } from '../../data/adminStore'
import { formatDate } from '../../data/portalOrder'
import { PageHeading } from './AdminUi'

export default function ContentPage({
  articles,
  setArticles,
}: {
  articles: AdminArticle[]
  setArticles: (value: AdminArticle[]) => void
}) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('راهنمای خرید')

  const persist = (next: AdminArticle[]) => {
    setArticles(next)
    saveAdminArticles(next)
  }

  const addArticle = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim()) return
    const item: AdminArticle = {
      id: `draft-${Date.now()}`,
      title: title.trim(),
      category,
      status: 'draft',
      updatedAt: new Date().toISOString(),
      views: 0,
    }
    persist([item, ...articles])
    setTitle('')
  }

  const changeStatus = (id: string, status: AdminArticle['status']) => {
    const next = articles.map((item) =>
      item.id === id ? { ...item, status, updatedAt: new Date().toISOString() } : item,
    )
    persist(next)
  }

  return (
    <>
      <PageHeading
        eyebrow="CONTENT STUDIO"
        title="مدیریت محتوا"
        description="فهرست مقاله‌ها و وضعیت انتشار محتوایی را مدیریت کنید؛ مقاله‌های منتشرشده در وبلاگ عمومی نمایش داده می‌شوند."
      />
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>ثبت عنوان مقاله</h3>
            <p>یک پیش‌نویس به فهرست محتوایی اضافه کنید؛ پس از انتشار در وبلاگ عمومی دیده می‌شود.</p>
          </div>
          <Plus size={18} />
        </div>
        <form className="admin-add-article" onSubmit={addArticle}>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="عنوان مقاله جدید..."
            required
          />
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option>راهنمای خرید</option>
            <option>طراحی و توسعه</option>
            <option>سئو</option>
            <option>بازاریابی دیجیتال</option>
            <option>آموزش</option>
          </select>
          <button className="button button-primary" type="submit">
            <Plus size={15} /> ایجاد پیش‌نویس
          </button>
        </form>
      </section>
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>تقویم محتوایی</h3>
            <p>{articles.length.toLocaleString('fa-IR')} عنوان در فهرست</p>
          </div>
          <FileText size={18} />
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>عنوان</th>
                <th>دسته‌بندی</th>
                <th>بازدید نمایشی</th>
                <th>آخرین ویرایش</th>
                <th>وضعیت انتشار</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((article) => (
                <tr key={article.id}>
                  <td>
                    <strong>{article.title}</strong>
                    <small>
                      <code>{article.id}</code>
                    </small>
                  </td>
                  <td>{article.category}</td>
                  <td>{article.views.toLocaleString('fa-IR')}</td>
                  <td>{formatDate(article.updatedAt)}</td>
                  <td>
                    <select
                      className="admin-status-select"
                      value={article.status}
                      onChange={(event) => changeStatus(article.id, event.target.value as AdminArticle['status'])}
                    >
                      <option value="draft">پیش‌نویس</option>
                      <option value="review">در انتظار بررسی</option>
                      <option value="published">منتشرشده</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="admin-note">
        <BookOpen size={17} />
        <span>
          مقاله‌های با وضعیت «منتشرشده» در وبلاگ عمومی نمایش داده می‌شوند؛ مقاله‌های پیش‌نویس و در انتظار بررسی پنهان
          می‌مانند. برای مقاله‌های ساخته‌شده از پنل که متن کامل ندارند، خلاصه یا متن جایگزین نمایش داده می‌شود؛ ویرایش
          متن کامل مقاله در این نسخه پیاده‌سازی نشده است.
        </span>
      </div>
    </>
  )
}
