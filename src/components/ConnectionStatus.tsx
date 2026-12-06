import { CircleCheck, CircleDashed, CircleX, LoaderCircle, Wifi } from 'lucide-react'

export type ConnectionState = 'idle' | 'requesting' | 'searching' | 'connecting' | 'connected' | 'reconnecting' | 'error'

const stateLabels: Record<ConnectionState, string> = {
  idle: 'Ready to connect',
  requesting: 'Requesting camera and microphone',
  searching: 'Searching for a person',
  connecting: 'Establishing video connection',
  connected: 'Connected',
  reconnecting: 'Reconnecting to the service',
  error: 'Connection unavailable',
}

const icons = {
  idle: CircleDashed,
  requesting: LoaderCircle,
  searching: LoaderCircle,
  connecting: LoaderCircle,
  connected: CircleCheck,
  reconnecting: Wifi,
  error: CircleX,
}

interface ConnectionStatusProps {
  state: ConnectionState
}

export function ConnectionStatus({ state }: ConnectionStatusProps) {
  const Icon = icons[state]
  return (
    <div className="connection-pill" data-status={state} role="status" aria-live="polite" aria-label={stateLabels[state]}>
      <Icon size={18} aria-hidden="true" className={['requesting', 'searching', 'connecting', 'reconnecting'].includes(state) ? 'icon-spin' : ''} />
      <span>{stateLabels[state]}</span>
    </div>
  )
}
