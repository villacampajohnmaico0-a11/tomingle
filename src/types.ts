export type SignalPayload =
  | { description: RTCSessionDescriptionInit }
  | { candidate: RTCIceCandidateInit }

export type ReportReason =
  | 'inappropriate'
  | 'spam'
  | 'underage'
  | 'harassment'
  | 'other'

export interface MatchPreferences {
  nearby: boolean
  country?: string
  showLocation: boolean
}

export type ServerMessage =
  | { type: 'matched'; initiator: boolean }
  | { type: 'presence'; online: number }
  | { type: 'match-scope'; scope: 'region' | 'country' | 'anywhere' }
  | { type: 'peer-location'; country: string }
  | { type: 'peer-location-clear' }
  | { type: 'signal'; signal: SignalPayload }
  | { type: 'chat'; text: string; id?: string }
  | { type: 'chat-sent'; id: string }
  | { type: 'media-state'; camera: boolean; mic: boolean }
  | { type: 'peer-left' }
  | { type: 'report-received' }
  | { type: 'error'; message: string; requestId?: string }

export type ClientMessage =
  | { type: 'join'; preferences: MatchPreferences }
  | { type: 'next'; preferences: MatchPreferences }
  | { type: 'clear-location' }
  | { type: 'leave' }
  | { type: 'signal'; signal: SignalPayload }
  | { type: 'chat'; text: string; id?: string }
  | { type: 'media-state'; camera: boolean; mic: boolean }
  | { type: 'report'; reason: ReportReason; note?: string }
  | { type: 'block' }

export interface ChatMessage {
  id: string
  mine: boolean
  text: string
  timestamp: number
  delivery?: 'sending' | 'sent' | 'failed'
}
