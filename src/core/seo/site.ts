export const SITE_URL = 'https://ospre.codesbysuman.workers.dev'

export const SITE_NAME = 'Ospre'

export const DEFAULT_TITLE = 'Ospre — Local-First Active Recall Reader'

export const DEFAULT_DESCRIPTION =
  'Ospre is a local-first Markdown study reader with highlights, bookmarks, active recall, doubt clearing, and mock tests. Your notes stay private on your device.'

export const OG_IMAGE = `${SITE_URL}/og-image.png`

export const OG_IMAGE_ALT = 'Ospre — study smarter with the notes you already have.'

export const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'

export const PRIVATE_ROBOTS = 'noindex, nofollow'

interface PageMetaOptions {
  title: string
  description: string
  path: string
  robots?: string
  type?: 'website' | 'article'
}

export function canonicalUrl(path: string) {
  if (path === '/') return `${SITE_URL}/`
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function pageMeta({
  title,
  description,
  path,
  robots = DEFAULT_ROBOTS,
  type = 'website',
}: PageMetaOptions) {
  const url = canonicalUrl(path)
  return [
    { title },
    { name: 'description', content: description },
    { name: 'robots', content: robots },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:type', content: type },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
  ]
}

export function canonicalLink(path: string) {
  return { rel: 'canonical', href: canonicalUrl(path) }
}
