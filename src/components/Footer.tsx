import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="site-footer">
      <p>© 2026 Tomingle</p>
      <nav className="footer-nav" aria-label="Legal">
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
        <a href="https://github.com/villacampajohnmaico0-a11/tomingle/issues" target="_blank" rel="noreferrer">
          Contact
        </a>
      </nav>
    </footer>
  )
}
