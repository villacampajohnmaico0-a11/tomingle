export type SignalPayload =
  | { description: RTCSessionDescriptionInit }
  | { candidate: RTCIceCandidateInit }

export type ReportReason =
  | 'inappropriate'
  | 'spam'
  | 'underage'
  | 'harassment'
  | 'other'

export type ServerMessage =
  | { type: 'matched'; initiator: boolean }
  | { type: 'signal'; signal: SignalPayload }
  | { type: 'chat'; text: string }
  | { type: 'peer-left' }
  | { type: 'report-received' }
  | { type: 'error'; message: string }

export type ClientMessage =
  | { type: 'join' }
  | { type: 'next' }
  | { type: 'leave' }
  | { type: 'signal'; signal: SignalPayload }
  | { type: 'chat'; text: string }
  | { type: 'report'; reason: ReportReason; note?: string }
  | { type: 'block' }

export interface ChatMessage {
  id: string
  mine: boolean
  text: string
  timestamp: number
}
