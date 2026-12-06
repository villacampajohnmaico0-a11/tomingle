interface OnlineIndicatorProps {
  online: number | null
}

export function OnlineIndicator({ online }: OnlineIndicatorProps) {
  if (online === null) return null

  return (
    <span className="online-indicator" role="status" aria-live="polite" aria-label={`${online} users online`}>
      <span className="online-indicator-dot" aria-hidden="true" />
      {online} online
    </span>
  )
}
