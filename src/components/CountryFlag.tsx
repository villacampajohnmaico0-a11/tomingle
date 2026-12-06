import 'flag-icons/css/flag-icons.min.css'

interface CountryFlagProps {
  code: string
  name: string
  className?: string
}

export function CountryFlag({ code, name, className = '' }: CountryFlagProps) {
  return (
    <span
      className={`country-flag fi fi-${code.toLowerCase()} ${className}`}
      role="img"
      aria-label={name}
      title={name}
    />
  )
}
