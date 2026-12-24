import { useEffect } from 'react'

export type SeoJsonLd = Record<string, unknown> | Array<Record<string, unknown>>

export type SeoOptions = {
  title: string
  description: string
  /** Canonical path (for example `/services/seo`). Defaults to the current pathname. */
  path?: string
  type?: 'website' | 'article'
  image?: string | null
  keywords?: string[]
  noindex?: boolean
  jsonLd?: SeoJsonLd
}

const SITE_NAME = 'استودیو دیجیتال'
const SITE_LOCALE = 'fa_IR'
const META_ID = 'seo-jsonld'

function siteOrigin(): string {
  const configured = (import.meta.env.VITE_WEB_URL as string | undefined)?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  return window.location.origin
}

export function absoluteSeoUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return `${siteOrigin()}${path.startsWith('/') ? path : `/${path}`}`
}

function ensureMeta(attribute: 'name' | 'property', key: string): HTMLMetaElement {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  return element
}

function setMeta(attribute: 'name' | 'property', key: string, value: string | null) {
  if (!value) {
    document.head.querySelector(`meta[${attribute}="${key}"]`)?.remove()
    return
  }
  ensureMeta(attribute, key).content = value
}

function ensureCanonical(): HTMLLinkElement {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!element) {
    element = document.createElement('link')
    element.rel = 'canonical'
    document.head.appendChild(element)
  }
  return element
}

function removeJsonLd() {
  document.getElementById(META_ID)?.remove()
}

function writeJsonLd(jsonLd: SeoJsonLd | undefined) {
  if (!jsonLd) {
    removeJsonLd()
    return
  }
  let script = document.getElementById(META_ID) as HTMLScriptElement | null
  if (!script) {
    script = document.createElement('script')
    script.id = META_ID
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify(jsonLd)
}

function applySeo(options: SeoOptions) {
  document.title = options.title
  setMeta('name', 'description', options.description)
  setMeta('name', 'robots', options.noindex ? 'noindex, nofollow' : 'index, follow')
  setMeta('name', 'keywords', options.keywords?.length ? options.keywords.join(', ') : null)

  const canonicalPath = options.path ?? window.location.pathname
  const canonicalUrl = absoluteSeoUrl(canonicalPath)
  ensureCanonical().href = canonicalUrl

  const image = options.image ? absoluteSeoUrl(options.image) : null
  setMeta('property', 'og:site_name', SITE_NAME)
  setMeta('property', 'og:locale', SITE_LOCALE)
  setMeta('property', 'og:type', options.type ?? 'website')
  setMeta('property', 'og:title', options.title)
  setMeta('property', 'og:description', options.description)
  setMeta('property', 'og:url', canonicalUrl)
  setMeta('property', 'og:image', image)

  setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary')
  setMeta('name', 'twitter:title', options.title)
  setMeta('name', 'twitter:description', options.description)
  setMeta('name', 'twitter:image', image)

  writeJsonLd(options.jsonLd)
}

/**
 * Updates document title, meta description, canonical URL, Open Graph/Twitter
 * tags and optional JSON-LD structured data. Passing null disables updates
 * (used by route-level fallback for pages that render their own SEO data).
 */
export function useSeo(options: SeoOptions | null) {
  const title = options?.title
  const description = options?.description
  const path = options?.path
  const type = options?.type
  const image = options?.image
  const noindex = options?.noindex
  const keywordsKey = options?.keywords?.join('\u001f') ?? ''
  const serializedJsonLd = options?.jsonLd ? JSON.stringify(options.jsonLd) : ''

  useEffect(() => {
    if (!title || !description) return
    applySeo({
      title,
      description,
      path: path ?? window.location.pathname,
      type,
      image,
      noindex,
      keywords: keywordsKey ? keywordsKey.split('\u001f') : undefined,
      jsonLd: serializedJsonLd ? (JSON.parse(serializedJsonLd) as SeoJsonLd) : undefined,
    })
  }, [title, description, path, type, image, noindex, keywordsKey, serializedJsonLd])
}
