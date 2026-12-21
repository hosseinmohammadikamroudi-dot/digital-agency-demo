import { useState, type FormEvent } from 'react'
import { BookOpen, Check, FileText, Pencil, Plus, RefreshCw, Save, Trash2, X } from 'lucide-react'
import type { Article, ArticleCreateInput, ArticleUpdateInput } from '@agency/shared'
import { formatDate } from '../../data/portalOrder'
import { useAdminArticles, useCreateArticle, useDeleteArticle, useUpdateArticle } from '../../hooks/useAdmin'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading } from './AdminUi'

const STATUS_LABELS: Record<Article['status'], string> = {
  draft: 'پیش‌نویس',
  review: 'در انتظار بررسی',
  published: 'منتشرشده',
  archived: 'بایگانی‌شده',
}

const CATEGORIES = ['راهنمای خرید', 'طراحی و توسعه', 'سئو و محتوا', 'بازاریابی دیجیتال', 'آموزش']

type SectionDraft = { heading: string; body: string }

type ArticleDraft = {
  title: string
  slug: string
  category: string
  status: Article['status']
  excerpt: string
  readingTime: string
  sections: SectionDraft[]
}

const EMPTY_DRAFT: ArticleDraft = {
  title: '',
  slug: '',
  category: CATEGORIES[0],
  status: 'draft',
  excerpt: '',
  readingTime: '',
  sections: [{ heading: 'مقدمه', body: '' }],
}

function toDraft(article: Article): ArticleDraft {
  return {
    title: article.title,
    slug: article.slug,
    category: article.category,
    status: article.status,
    excerpt: article.excerpt ?? '',
    readingTime: article.readingTime ?? '',
    sections:
      article.body.length > 0
        ? article.body.map((section) => ({ heading: section.heading, body: section.body }))
        : [{ heading: 'مقدمه', body: '' }],
  }
}

type PayloadResult =
  { ok: true; value: Omit<ArticleCreateInput, 'slug'> & { slug?: string } } | { ok: false; message: string }

function buildPayload(draft: ArticleDraft): PayloadResult {
  const title = draft.title.trim()
  const category = draft.category.trim()
  const slug = draft.slug.trim()
  if (!title) return { ok: false, message: 'عنوان مقاله نمی‌تواند خالی باشد.' }
  if (!category) return { ok: false, message: 'دسته‌بندی مقاله نمی‌تواند خالی باشد.' }
  if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return {
      ok: false,
      message: 'نامک مقاله باید فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.',
    }
  }
  const body: { heading: string; body: string }[] = []
  for (const [index, section] of draft.sections.entries()) {
    const heading = section.heading.trim()
    const text = section.body.trim()
    if (!heading && !text) continue
    if (!heading || !text) {
      return {
        ok: false,
        message: `عنوان و متن بخش ${index + 1} باید هر دو تکمیل شوند یا هر دو خالی بمانند.`,
      }
    }
    body.push({ heading, body: text })
  }
  const excerpt = draft.excerpt.trim()
  const readingTime = draft.readingTime.trim()
  return {
    ok: true,
    value: {
      title,
      category,
      status: draft.status,
      excerpt: excerpt || null,
      readingTime: readingTime || null,
      body,
      ...(slug ? { slug } : {}),
    },
  }
}

export default function ContentPage() {
  const articlesQuery = useAdminArticles()
  const createArticle = useCreateArticle()
  const updateArticle = useUpdateArticle()
  const deleteArticle = useDeleteArticle()

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<ArticleDraft>(EMPTY_DRAFT)
  const [error, setError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)

  const articles = articlesQuery.data ?? []
  const pending = createArticle.isPending || updateArticle.isPending

  const openCreate = () => {
    setEditingId(null)
    setDraft(EMPTY_DRAFT)
    setEditorOpen(true)
    setError(null)
    setSavedMessage(null)
  }

  const openEdit = (article: Article) => {
    setEditingId(article.id)
    setDraft(toDraft(article))
    setEditorOpen(true)
    setError(null)
    setSavedMessage(null)
  }

  const closeEditor = () => {
    setEditorOpen(false)
    setEditingId(null)
    setError(null)
  }

  const updateSection = (index: number, patch: Partial<SectionDraft>) => {
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section, sectionIndex) =>
        sectionIndex === index ? { ...section, ...patch } : section,
      ),
    }))
  }

  const addSection = () => {
    setDraft((current) => ({ ...current, sections: [...current.sections, { heading: '', body: '' }] }))
  }

  const removeSection = (index: number) => {
    setDraft((current) => ({
      ...current,
      sections: current.sections.filter((_, sectionIndex) => sectionIndex !== index),
    }))
  }

  const saveArticle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSavedMessage(null)
    const payload = buildPayload(draft)
    if (!payload.ok) {
      setError(payload.message)
      return
    }
    try {
      if (editingId) {
        const input: ArticleUpdateInput = {
          ...payload.value,
          ...(payload.value.slug ? { slug: payload.value.slug } : {}),
        }
        const { article } = await updateArticle.mutateAsync({ id: editingId, input })
        setSavedMessage(`مقاله «${article.title}» با وضعیت «${STATUS_LABELS[article.status]}» ذخیره شد.`)
      } else {
        const input: ArticleCreateInput = payload.value
        const { article } = await createArticle.mutateAsync(input)
        setSavedMessage(`مقاله «${article.title}» با وضعیت «${STATUS_LABELS[article.status]}» ایجاد شد.`)
      }
      setEditorOpen(false)
      setEditingId(null)
    } catch (saveError) {
      setError(toApiError(saveError).message)
    }
  }

  const removeArticle = async (article: Article) => {
    if (!window.confirm(`مقاله «${article.title}» حذف شود؟ این کار قابل بازگشت نیست.`)) return
    setError(null)
    setSavedMessage(null)
    try {
      await deleteArticle.mutateAsync(article.id)
      if (editingId === article.id) {
        setEditorOpen(false)
        setEditingId(null)
      }
      setSavedMessage(`مقاله «${article.title}» حذف شد.`)
    } catch (deleteError) {
      setError(toApiError(deleteError).message)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="CONTENT STUDIO"
        title="مدیریت محتوا"
        description="مقاله‌ها، متن کامل، خلاصه و وضعیت انتشار را مدیریت کنید؛ مقاله‌های منتشرشده در وبلاگ عمومی نمایش داده می‌شوند."
        action={
          <button type="button" className="button button-primary" onClick={openCreate}>
            <Plus size={15} /> مقاله جدید
          </button>
        }
      />
      {error && (
        <div className="portal-error-banner" role="alert">
          <span>{error}</span>
        </div>
      )}
      {savedMessage && (
        <div className="admin-note" role="status">
          <Check size={17} />
          <span>{savedMessage}</span>
          <button type="button" aria-label="بستن پیام" onClick={() => setSavedMessage(null)}>
            <X size={15} />
          </button>
        </div>
      )}
      {editorOpen && (
        <section className="portal-card admin-card">
          <div className="portal-card-heading">
            <div>
              <h3>{editingId ? 'ویرایش مقاله' : 'مقاله جدید'}</h3>
              <p>عنوان، نامک، خلاصه و بخش‌های متن را وارد کنید؛ تغییرات فقط با ذخیره روی سرور اعمال می‌شوند.</p>
            </div>
            <button type="button" className="icon-button" onClick={closeEditor} aria-label="بستن ویرایشگر">
              <X size={17} />
            </button>
          </div>
          <form className="admin-editor-form" onSubmit={saveArticle}>
            <div className="admin-form-grid">
              <label>
                عنوان مقاله
                <input
                  value={draft.title}
                  onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                  required
                />
              </label>
              <label>
                نامک (انگلیسی) — اختیاری
                <input
                  dir="ltr"
                  value={draft.slug}
                  onChange={(event) => setDraft((current) => ({ ...current, slug: event.target.value }))}
                  placeholder="website-cost-guide"
                />
              </label>
              <label>
                دسته‌بندی
                <input
                  list="article-categories"
                  value={draft.category}
                  onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}
                  required
                />
                <datalist id="article-categories">
                  {CATEGORIES.map((category) => (
                    <option value={category} key={category} />
                  ))}
                </datalist>
              </label>
              <label>
                وضعیت انتشار
                <select
                  value={draft.status}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, status: event.target.value as Article['status'] }))
                  }
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                زمان مطالعه — اختیاری
                <input
                  value={draft.readingTime}
                  onChange={(event) => setDraft((current) => ({ ...current, readingTime: event.target.value }))}
                  placeholder="۶ دقیقه"
                />
              </label>
            </div>
            <label className="admin-form-field">
              خلاصه مقاله
              <textarea
                rows={2}
                value={draft.excerpt}
                onChange={(event) => setDraft((current) => ({ ...current, excerpt: event.target.value }))}
                placeholder="خلاصه کوتاه برای کارت مقاله و توضیح صفحه"
              />
            </label>
            <div className="admin-sections-head">
              <div>
                <strong>بخش‌های مقاله</strong>
                <small>هر بخش یک عنوان و متن دارد؛ بخش‌های کاملاً خالی ذخیره نمی‌شوند.</small>
              </div>
              <button type="button" className="button button-outline admin-add-section" onClick={addSection}>
                <Plus size={14} /> افزودن بخش
              </button>
            </div>
            <div className="admin-section-editor-list">
              {draft.sections.map((section, index) => (
                <div className="admin-section-editor" key={index}>
                  <div className="admin-section-editor-head">
                    <span>بخش {index + 1}</span>
                    <button
                      type="button"
                      className="button admin-row-delete"
                      onClick={() => removeSection(index)}
                      disabled={draft.sections.length <= 1}
                      aria-label={`حذف بخش ${index + 1}`}
                    >
                      <Trash2 size={14} /> حذف بخش
                    </button>
                  </div>
                  <input
                    value={section.heading}
                    onChange={(event) => updateSection(index, { heading: event.target.value })}
                    placeholder="عنوان بخش"
                    aria-label={`عنوان بخش ${index + 1}`}
                  />
                  <textarea
                    rows={4}
                    value={section.body}
                    onChange={(event) => updateSection(index, { body: event.target.value })}
                    placeholder="متن این بخش..."
                    aria-label={`متن بخش ${index + 1}`}
                  />
                </div>
              ))}
            </div>
            <div className="admin-editor-actions">
              <button type="submit" className="button button-primary" disabled={pending}>
                <Save size={15} /> {pending ? 'در حال ذخیره...' : editingId ? 'ذخیره تغییرات مقاله' : 'ایجاد مقاله'}
              </button>
              <button type="button" className="button button-outline" onClick={closeEditor} disabled={pending}>
                انصراف
              </button>
            </div>
          </form>
        </section>
      )}
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>فهرست مقاله‌ها</h3>
            <p>{articles.length.toLocaleString('fa-IR')} مقاله در سرور ثبت شده است</p>
          </div>
          <FileText size={18} />
        </div>
        {articlesQuery.isLoading ? (
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت مقاله‌ها...
          </div>
        ) : articlesQuery.isError ? (
          <EmptyPanel
            title="دریافت مقاله‌ها ناموفق بود"
            description={toApiError(articlesQuery.error).message}
            action={
              <button type="button" className="button button-primary" onClick={() => void articlesQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            }
          />
        ) : articles.length === 0 ? (
          <EmptyPanel
            title="هنوز مقاله‌ای ثبت نشده است"
            description="با دکمه «مقاله جدید» اولین مقاله را ایجاد کنید."
            action={
              <button type="button" className="button button-primary" onClick={openCreate}>
                <Plus size={15} /> مقاله جدید
              </button>
            }
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>عنوان</th>
                  <th>دسته‌بندی</th>
                  <th>بازدید</th>
                  <th>آخرین ویرایش</th>
                  <th>وضعیت انتشار</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((article) => {
                  const deleting = deleteArticle.isPending && deleteArticle.variables === article.id
                  return (
                    <tr key={article.id}>
                      <td>
                        <strong>{article.title}</strong>
                        <small>
                          <code>{article.slug}</code>
                        </small>
                      </td>
                      <td>{article.category}</td>
                      <td>{article.views.toLocaleString('fa-IR')}</td>
                      <td>{formatDate(article.updatedAt)}</td>
                      <td>
                        <span className={`admin-status-badge is-${article.status}`}>
                          {STATUS_LABELS[article.status]}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="button button-outline admin-table-action"
                            onClick={() => openEdit(article)}
                          >
                            <Pencil size={13} /> ویرایش
                          </button>
                          <button
                            type="button"
                            className="button admin-row-delete"
                            disabled={deleting}
                            onClick={() => void removeArticle(article)}
                          >
                            <Trash2 size={13} /> {deleting ? '...' : 'حذف'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="admin-note">
        <BookOpen size={17} />
        <span>
          فقط مقاله‌های با وضعیت «منتشرشده» در وبلاگ عمومی دیده می‌شوند. متن کامل مقاله از بخش‌های تعریف‌شده ساخته
          می‌شود و خلاصه مقاله در کارت فهرست و توضیح صفحه جزئیات نمایش داده می‌شود.
        </span>
      </div>
    </>
  )
}
