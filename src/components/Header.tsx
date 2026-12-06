import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from './Button'
import { Logo } from './Logo'

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="site-header">
      <Logo />
      <Button
        className="nav-toggle"
        variant="icon"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        aria-controls="main-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X size={20} /> : <Menu size={20} />}
      </Button>
      <nav id="main-navigation" className="top-nav" data-open={menuOpen}>
        <Link to="/chat" onClick={() => setMenuOpen(false)}>Video chat</Link>
        <a href="/#safety" onClick={() => setMenuOpen(false)}>Safety</a>
        <Link className="button button--primary button--md" to="/chat" onClick={() => setMenuOpen(false)}>
          Start chatting
        </Link>
      </nav>
    </header>
  )
}
