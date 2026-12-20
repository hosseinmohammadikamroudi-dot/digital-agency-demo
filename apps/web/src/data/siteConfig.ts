export type SiteSocialLink = { label: string; href: string }

const contactEmail = (import.meta.env.VITE_CONTACT_EMAIL ?? '').trim()

/**
 * Central place for public brand/contact details.
 * Provide VITE_CONTACT_EMAIL at build time to show the email on the contact page
 * and footer. Social links stay hidden until real URLs are added here.
 */
export const siteConfig = {
  name: 'استودیو دیجیتال',
  tagline: 'از ایده تا رشد آنلاین',
  email: contactEmail ? contactEmail : null,
  socialLinks: [] as SiteSocialLink[],
}
