import { useEffect, useMemo } from 'react'
import { type SeoPage } from '../seo-data'

const siteUrl = 'https://tomingle.vercel.app'
const shareImage = `${siteUrl}/og-image.png`

interface SeoProps {
  page: SeoPage
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.append(element)
  }
  element.content = content
}

export function Seo({ page }: SeoProps) {
  const canonicalUrl = page.path ? new URL(page.path, siteUrl).toString() : null
  const robots = page.index ? 'index,follow' : 'noindex,follow'
  const meta = useMemo(() => [
    { attribute: 'name' as const, key: 'description', content: page.description },
    { attribute: 'name' as const, key: 'robots', content: robots },
    { attribute: 'property' as const, key: 'og:type', content: 'website' },
    { attribute: 'property' as const, key: 'og:site_name', content: 'Tomingle' },
    { attribute: 'property' as const, key: 'og:title', content: page.title },
    { attribute: 'property' as const, key: 'og:description', content: page.description },
    ...(canonicalUrl ? [{ attribute: 'property' as const, key: 'og:url', content: canonicalUrl }] : []),
    { attribute: 'property' as const, key: 'og:image', content: shareImage },
    { attribute: 'property' as const, key: 'og:image:secure_url', content: shareImage },
    { attribute: 'property' as const, key: 'og:image:type', content: 'image/png' },
    { attribute: 'property' as const, key: 'og:image:width', content: '1200' },
    { attribute: 'property' as const, key: 'og:image:height', content: '630' },
    { attribute: 'property' as const, key: 'og:image:alt', content: 'Tomingle - spontaneous random video chat' },
    { attribute: 'name' as const, key: 'twitter:card', content: 'summary_large_image' },
    { attribute: 'name' as const, key: 'twitter:title', content: page.title },
    { attribute: 'name' as const, key: 'twitter:description', content: page.description },
    { attribute: 'name' as const, key: 'twitter:image', content: shareImage },
    { attribute: 'name' as const, key: 'twitter:image:alt', content: 'Tomingle - spontaneous random video chat' },
  ], [canonicalUrl, page.description, page.title, robots])

  useEffect(() => {
    document.title = page.title
    meta.forEach(({ attribute, key, content }) => setMeta(attribute, key, content))

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonicalUrl) {
      if (!canonical) {
        canonical = document.createElement('link')
        canonical.rel = 'canonical'
        document.head.append(canonical)
      }
      canonical.href = canonicalUrl
    } else {
      canonical?.remove()
      document.head.querySelector('meta[property="og:url"]')?.remove()
    }
  }, [canonicalUrl, page, meta])

  return (
    <>
      {page.structuredData?.map((data, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
      ))}
    </>
  )
}
