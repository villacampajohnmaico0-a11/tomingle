import { useCallback, useEffect, useRef, useState } from 'react'
import type { ClientMessage, MatchPreferences, ReportReason, ServerMessage, SignalPayload } from '../types'

export type SignalingStatus = 'offline' | 'connecting' | 'connected' | 'reconnecting' | 'error'

const maxReconnects = 5

function logSignaling(event: string, details: Record<string, unknown>) {
  if (new URLSearchParams(window.location.search).get('debug') === '1') {
    console.info('[Tomingle signaling]', event, details)
  }
}

function getSignalUrl(): string {
  const configuredUrl = import.meta.env.VITE_SIGNAL_URL?.trim()
  if (configuredUrl) return configuredUrl
  if (import.meta.env.PROD) return ''

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/signal`
}

function isServerMessage(value: unknown): value is ServerMessage {
  if (!value || typeof value !== 'object' || !('type' in value)) return false
  const message = value as Record<string, unknown>

  if (message.type === 'matched') return typeof message.initiator === 'boolean'
  if (message.type === 'presence') return typeof message.online === 'number' && Number.isSafeInteger(message.online) && message.online >= 0
  if (message.type === 'match-scope') return message.scope === 'region' || message.scope === 'country' || message.scope === 'anywhere'
  if (message.type === 'peer-location') return typeof message.country === 'string'
  if (message.type === 'signal') return Boolean(message.signal && typeof message.signal === 'object')
  if (message.type === 'chat') return typeof message.text === 'string'
    && (message.id === undefined || typeof message.id === 'string')
  if (message.type === 'chat-sent') return typeof message.id === 'string'
  if (message.type === 'media-state') return typeof message.camera === 'boolean' && typeof message.mic === 'boolean'
  if (message.type === 'peer-left' || message.type === 'peer-location-clear' || message.type === 'report-received') return true
  return message.type === 'error' && typeof message.message === 'string'
    && (message.requestId === undefined || typeof message.requestId === 'string')
}

export function useSignaling(
  onMessage: (message: ServerMessage) => void,
  onStatusChange?: (status: SignalingStatus) => void,
) {
  const socketRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stableTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const shouldJoin = useRef(false)
  const preferencesRef = useRef<MatchPreferences>({ nearby: false, showLocation: false })
  const retryCount = useRef(0)
  const connectRef = useRef<(isReconnect: boolean) => void>(() => {})
  const handlerRef = useRef(onMessage)
  const statusHandlerRef = useRef(onStatusChange)
  const [status, setStatus] = useState<SignalingStatus>('offline')

  useEffect(() => {
    handlerRef.current = onMessage
    statusHandlerRef.current = onStatusChange
  }, [onMessage, onStatusChange])

  const updateStatus = useCallback((next: SignalingStatus) => {
    setStatus(next)
    statusHandlerRef.current?.(next)
  }, [])

  const send = useCallback((message: ClientMessage): boolean => {
    const socket = socketRef.current
    logSignaling('outgoing message', {
      type: message.type,
      readyState: socket?.readyState ?? 'no socket',
      socketIsCurrent: socket !== null && socket === socketRef.current,
    })
    if (!socket || socket.readyState !== WebSocket.OPEN) return false
    socket.send(JSON.stringify(message))
    return true
  }, [])

  const connect = useCallback((isReconnect: boolean) => {
    const current = socketRef.current
    if (current?.readyState === WebSocket.OPEN || current?.readyState === WebSocket.CONNECTING) return

    updateStatus(isReconnect ? 'reconnecting' : 'connecting')
    const signalUrl = getSignalUrl()
    if (!signalUrl) {
      updateStatus('error')
      handlerRef.current({
        type: 'error',
        message: 'Video signaling is not configured. Set VITE_SIGNAL_URL in Vercel to your WebSocket service URL.',
      })
      return
    }

    let endpoint: URL
    try {
      endpoint = new URL(signalUrl)
      if (endpoint.protocol !== 'ws:' && endpoint.protocol !== 'wss:') throw new Error('Unsupported protocol')
      if (window.location.protocol === 'https:' && endpoint.protocol !== 'wss:') throw new Error('Secure pages require WSS')
    } catch {
      updateStatus('error')
      handlerRef.current({ type: 'error', message: 'VITE_SIGNAL_URL must be an absolute WebSocket URL (wss:// in production).' })
      return
    }

    let socket: WebSocket
    try {
      socket = new WebSocket(endpoint)
    } catch {
      updateStatus('error')
      handlerRef.current({ type: 'error', message: 'The configured WebSocket URL could not be opened.' })
      return
    }
    socketRef.current = socket

    socket.onopen = () => {
      updateStatus('connected')
      if (shouldJoin.current) {
        socket.send(JSON.stringify({ type: 'join', preferences: preferencesRef.current } satisfies ClientMessage))
      }
      if (stableTimer.current) clearTimeout(stableTimer.current)
      stableTimer.current = setTimeout(() => { retryCount.current = 0 }, 30_000)
    }

    socket.onmessage = (event) => {
      if (typeof event.data !== 'string') {
        updateStatus('error')
        handlerRef.current({ type: 'error', message: 'The signaling service sent an invalid message.' })
        return
      }

      try {
        const parsed: unknown = JSON.parse(event.data)
        logSignaling('incoming message', {
          type: parsed && typeof parsed === 'object' && 'type' in parsed && typeof parsed.type === 'string'
            ? parsed.type
            : 'invalid',
          readyState: socket.readyState,
          socketIsCurrent: socket === socketRef.current,
        })
        if (!isServerMessage(parsed)) throw new Error('Invalid signaling message shape')
        if (parsed.type === 'peer-left') shouldJoin.current = false
        if (parsed.type === 'matched' || parsed.type === 'chat' || parsed.type === 'signal') retryCount.current = 0
        handlerRef.current(parsed)
      } catch {
        updateStatus('error')
        handlerRef.current({ type: 'error', message: 'The signaling service sent an invalid message.' })
      }
    }

    socket.onerror = () => {
      if (socket.readyState !== WebSocket.CLOSED) socket.close()
    }

    socket.onclose = (event) => {
      logSignaling('socket closed', {
        code: event.code,
        reason: event.reason,
        wasClean: event.wasClean,
        socketIsCurrent: socket === socketRef.current,
      })
      if (socketRef.current !== socket) return
      socketRef.current = null
      if (stableTimer.current) clearTimeout(stableTimer.current)
      if (!shouldJoin.current) {
        updateStatus('offline')
        return
      }
      if (retryCount.current >= maxReconnects) {
        updateStatus('error')
        handlerRef.current({ type: 'error', message: 'Could not reconnect after several attempts. Please try again.' })
        return
      }

      const delay = Math.min(8000, 500 * (2 ** retryCount.current))
      retryCount.current += 1
      updateStatus('reconnecting')
      reconnectTimer.current = setTimeout(() => connectRef.current(true), delay)
    }
  }, [updateStatus])

  useEffect(() => {
    connectRef.current = connect
  }, [connect])

  const join = useCallback((preferences: MatchPreferences) => {
    if (shouldJoin.current) return
    preferencesRef.current = preferences
    shouldJoin.current = true
    if (!send({ type: 'join', preferences })) connect(false)
  }, [connect, send])

  const next = useCallback((preferences: MatchPreferences) => {
    preferencesRef.current = preferences
    shouldJoin.current = true
    if (!send({ type: 'next', preferences })) connect(true)
  }, [connect, send])

  const leave = useCallback(() => {
    shouldJoin.current = false
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
    send({ type: 'leave' })
    const socket = socketRef.current
    socketRef.current = null
    socket?.close(1000, 'User left')
    updateStatus('offline')
  }, [send, updateStatus])

  const sendChat = useCallback((text: string, id: string) => send({ type: 'chat', text, id }), [send])
  const sendMediaState = useCallback((camera: boolean, mic: boolean) => (
    send({ type: 'media-state', camera, mic })
  ), [send])
  const clearLocation = useCallback(() => {
    preferencesRef.current = { nearby: false, showLocation: false }
    return send({ type: 'clear-location' })
  }, [send])
  const sendSignal = useCallback((signal: SignalPayload) => send({ type: 'signal', signal }), [send])
  const sendReport = useCallback((reason: ReportReason, note: string) => (
    send({ type: 'report', reason, note })
  ), [send])
  const blockAndSkip = useCallback((preferences: MatchPreferences) => {
    preferencesRef.current = preferences
    shouldJoin.current = true
    const blocked = send({ type: 'block' })
    const skipped = send({ type: 'next', preferences })
    if (!blocked || !skipped) connect(true)
    return blocked && skipped
  }, [connect, send])

  useEffect(() => () => {
    shouldJoin.current = false
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
    if (stableTimer.current) clearTimeout(stableTimer.current)
    const socket = socketRef.current
    socketRef.current = null
    socket?.close(1000, 'Page closed')
  }, [])

  return { status, join, next, leave, send, sendChat, sendMediaState, clearLocation, sendSignal, sendReport, blockAndSkip }
}
