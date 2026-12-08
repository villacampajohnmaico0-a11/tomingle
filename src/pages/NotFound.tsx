import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { Seo } from '../components/Seo'
import { seoPages } from '../seo-data'

export function NotFound() {
  return (
    <main className="not-found">
      <Seo page={seoPages.notFound} />
      <Logo />
      <h1>Page not found</h1>
      <p className="modal-copy">That address does not match a Tomingle page.</p>
      <Link className="button button--primary button--md" to="/">Return home</Link>
    </main>
  )
}
