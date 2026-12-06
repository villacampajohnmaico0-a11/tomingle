import { ChevronDown, Globe2, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { CountryFlag } from './CountryFlag'

export interface CountryOption {
  code: string
  name: string
}

interface CountrySelectorProps {
  value: string
  options: CountryOption[]
  disabled?: boolean
  onChange: (code: string) => void
}

export function CountrySelector({ value, options, disabled = false, onChange }: CountrySelectorProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listboxId = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const selectedCountry = options.find((option) => option.code === value)
  const matches = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const filtered = normalizedQuery
      ? options.filter(({ code, name }) => (
        name.toLocaleLowerCase().includes(normalizedQuery)
        || code.toLocaleLowerCase().includes(normalizedQuery)
      ))
      : options
    return filtered.slice(0, normalizedQuery ? 20 : 12)
  }, [options, query])
  const activeOption = matches[activeIndex]

  useEffect(() => {
    if (!open) return
    searchRef.current?.focus()
  }, [open])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  useEffect(() => {
    if (!open || !activeOption) return
    document.getElementById(`${listboxId}-option-${activeOption.code}`)?.scrollIntoView({ block: 'nearest' })
  }, [activeOption, listboxId, open])

  const close = (restoreFocus = false) => {
    setOpen(false)
    setQuery('')
    if (restoreFocus) triggerRef.current?.focus()
  }

  const select = (country: CountryOption) => {
    onChange(country.code)
    close(true)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (matches.length) setActiveIndex((index) => Math.min(index + 1, matches.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && activeOption) {
      event.preventDefault()
      select(activeOption)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }
  }

  return (
    <div className="country-selector" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="country-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={selectedCountry ? `Country: ${selectedCountry.name}. Change country` : 'Choose your country'}
        disabled={disabled}
        onClick={() => {
          setQuery('')
          setActiveIndex(0)
          setOpen((current) => !current)
        }}
      >
        {selectedCountry
          ? <CountryFlag code={selectedCountry.code} name={selectedCountry.name} />
          : <Globe2 size={18} aria-hidden="true" />}
        <span>{selectedCountry?.name ?? 'Choose a country'}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>

      {open && (
        <div className="country-selector-layer">
          <button
            type="button"
            className="country-selector-backdrop"
            aria-label="Close country selector"
            onClick={() => close(true)}
          />
          <section className="country-select-panel" role="dialog" aria-label="Choose a country">
            <label className="country-search">
              <Search size={18} aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                role="combobox"
                aria-label="Search countries by name or ISO code"
                aria-autocomplete="list"
                aria-expanded="true"
                aria-controls={listboxId}
                aria-activedescendant={activeOption ? `${listboxId}-option-${activeOption.code}` : undefined}
                placeholder="Search countries or codes"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActiveIndex(0)
                }}
                onKeyDown={handleKeyDown}
              />
            </label>
            <div className="country-select-results" id={listboxId} role="listbox" aria-label="Countries">
              {matches.map((country, index) => (
                <div
                  className="country-select-option"
                  data-active={index === activeIndex}
                  id={`${listboxId}-option-${country.code}`}
                  key={country.code}
                  role="option"
                  aria-selected={value === country.code}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => select(country)}
                >
                  <CountryFlag code={country.code} name={country.name} />
                  <span>{country.name}</span>
                  <small>{country.code}</small>
                </div>
              ))}
              {matches.length === 0 && (
                <p className="country-select-empty" role="status">No countries match that search.</p>
              )}
            </div>
            <p className="country-select-hint" aria-live="polite">
              {query.trim()
                ? 'Use the arrow keys to navigate, then press Enter. Refine the search if needed.'
                : 'Type a country name or ISO code to search all countries.'}
            </p>
          </section>
        </div>
      )}
    </div>
  )
}
