import { Suspense } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { TextPage } from './pages/TextPage'

export function renderPage(pathname: string) {
  const fallback = <p className="visually-hidden" role="status">Loading page</p>
  let page
  if (pathname === '/') page = <Home />
  else if (pathname === '/privacy') page = <Suspense fallback={fallback}><TextPage kind="privacy" /></Suspense>
  else if (pathname === '/terms') page = <Suspense fallback={fallback}><TextPage kind="terms" /></Suspense>
  else if (pathname === '/chat') page = null
  else page = <Suspense fallback={fallback}><NotFound /></Suspense>

  return renderToString(
    <MemoryRouter initialEntries={[pathname]}>
      {page}
    </MemoryRouter>,
  )
}
