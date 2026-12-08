import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const escapeAttribute = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')

function setMeta(html, attribute, key, content) {
  const tag = `<meta ${attribute}="${key}" content="${escapeAttribute(content)}" />`
  const pattern = new RegExp(`<meta\\s+[^>]*\\b${attribute}="${escapeRegex(key)}"[^>]*>`, 'i')
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n  </head>`)
}

function applyPageMetadata(template, page) {
  const canonicalUrl = page.path ? new URL(page.path, 'https://tomingle.vercel.app').toString() : null
  let html = template.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttribute(page.title)}</title>`)
  const entries = [
    ['name', 'description', page.description],
    ['name', 'robots', page.index ? 'index,follow' : 'noindex,follow'],
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', 'Tomingle'],
    ['property', 'og:title', page.title],
    ['property', 'og:description', page.description],
    ...(canonicalUrl ? [['property', 'og:url', canonicalUrl]] : []),
    ['property', 'og:image', 'https://tomingle.vercel.app/og-image.png'],
    ['property', 'og:image:secure_url', 'https://tomingle.vercel.app/og-image.png'],
    ['property', 'og:image:type', 'image/png'],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', 'Tomingle - spontaneous random video chat'],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', page.title],
    ['name', 'twitter:description', page.description],
    ['name', 'twitter:image', 'https://tomingle.vercel.app/og-image.png'],
    ['name', 'twitter:image:alt', 'Tomingle - spontaneous random video chat'],
  ]
  for (const [attribute, key, content] of entries) html = setMeta(html, attribute, key, content)

  const canonicalPattern = /<link\s+[^>]*\brel="canonical"[^>]*>/i
  if (canonicalUrl) {
    const canonical = `<link rel="canonical" href="${canonicalUrl}" />`
    html = canonicalPattern.test(html)
      ? html.replace(canonicalPattern, canonical)
      : html.replace('</head>', `  ${canonical}\n  </head>`)
  } else {
    html = html.replace(canonicalPattern, '')
    html = html.replace(/<meta\s+[^>]*\bproperty="og:url"[^>]*>/i, '')
  }
  return html
}

const pages = [
  { pathname: '/', seo: 'home', output: 'index.html' },
  { pathname: '/chat', seo: 'chat', output: 'chat/index.html' },
  { pathname: '/privacy', seo: 'privacy', output: 'privacy/index.html' },
  { pathname: '/terms', seo: 'terms', output: 'terms/index.html' },
  { pathname: '/not-found', seo: 'notFound', output: '404.html' },
]

const server = await createServer({
  configFile: resolve(root, 'vite.config.ts'),
  mode: 'production',
  server: { middlewareMode: true },
  appType: 'custom',
})

try {
  const [{ renderPage }, { seoPages }] = await Promise.all([
    server.ssrLoadModule('/src/entry-server.tsx'),
    server.ssrLoadModule('/src/seo-data.ts'),
  ])
  const template = await readFile(resolve(dist, 'index.html'), 'utf8')

  for (const { pathname, seo, output } of pages) {
    const markup = await renderPage(pathname)
    const html = applyPageMetadata(template, seoPages[seo])
      .replace('<div id="root"></div>', `<div id="root">${markup}</div>`)
    const destination = resolve(dist, output)
    await mkdir(dirname(destination), { recursive: true })
    await writeFile(destination, html)
  }
} finally {
  await server.close()
}
