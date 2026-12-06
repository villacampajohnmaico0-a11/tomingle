import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'

export function NotFound() {
  return (
    <main className="not-found">
      <Logo />
      <h1>Page not found</h1>
      <p className="modal-copy">That address does not match a Tomingle page.</p>
      <Link className="button button--primary button--md" to="/">Return home</Link>
    </main>
  )
}
