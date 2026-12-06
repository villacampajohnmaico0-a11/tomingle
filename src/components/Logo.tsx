import { Video } from 'lucide-react'
import { Link } from 'react-router-dom'

interface LogoProps {
  compact?: boolean
}

export function Logo({ compact = false }: LogoProps) {
  return (
    <Link className={`brand${compact ? ' brand--compact' : ''}`} to="/" aria-label="Tomingle home">
      <span className="brand-mark" aria-hidden="true"><Video size={20} strokeWidth={2.4} /></span>
      <span>tomingle</span>
    </Link>
  )
}
