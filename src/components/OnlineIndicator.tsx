interface OnlineIndicatorProps {
  online: number | null
}

export function OnlineIndicator({ online }: OnlineIndicatorProps) {
  if (online === null) return null
  const label = online === 0 ? 'Be the first online' : `${online} ${online === 1 ? 'person' : 'people'} online`

  return (
    <span className="online-indicator" role="status" aria-live="polite" aria-label={label}>
      <span className="online-indicator-dot" aria-hidden="true" />
      {online === 0 ? label : `${online} online`}
    </span>
  )
}
