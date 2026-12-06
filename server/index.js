import { appendFile, mkdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { WebSocket, WebSocketServer } from 'ws'
import countryCodes from '../shared/country-codes.json' with { type: 'json' }

const defaultOrigins = [
  'https://localhost:5174',
  'https://127.0.0.1:5174',
  'https://192.168.1.11:5174',
]
const allowedReasons = new Set(['inappropriate', 'spam', 'underage', 'harassment', 'other'])
const allowedCountryCodes = new Set(countryCodes)
const levels = { error: 0, warn: 1, info: 2, debug: 3 }

function parseOrigins(value) {
  return value.split(',').map((origin) => origin.trim()).filter(Boolean)
}

function positiveInteger(value, name) {
  if (!Number.isSafeInteger(value) || value < 1) throw new RangeError(`${name} must be a positive integer.`)
  return value
}

function validPort(value) {
  if (!Number.isInteger(value) || value < 0 || value > 65_535) throw new RangeError('SIGNAL_PORT must be between 0 and 65535.')
  return value
}

function hasOnlyKeys(value, keys) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every((key) => keys.includes(key))
    && keys.every((key) => key in value)
}

function getRequestId(value) {
  return isOptionalObject(value)
    && typeof value.id === 'string'
    && value.id.length > 0
    && value.id.length <= 80
    ? value.id
    : undefined
}

function isOptionalObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function cleanText(value) {
  return [...value]
    .filter((character) => {
      const code = character.charCodeAt(0)
      return code >= 0x20 && (code < 0x7f || code > 0x9f)
    })
    .join('')
    .trim()
}

function validateSignal(signal) {
  if (!isOptionalObject(signal)) return false
  const keys = Object.keys(signal)
  if (keys.length !== 1) return false

  if ('description' in signal) {
    const { description } = signal
    return hasOnlyKeys(description, ['type', 'sdp'])
      && (description.type === 'offer' || description.type === 'answer')
      && typeof description.sdp === 'string'
      && description.sdp.length > 0
      && description.sdp.length <= 24 * 1024
  }

  if ('candidate' in signal) {
    const candidate = signal.candidate
    if (!isOptionalObject(candidate)) return false
    if (!Object.keys(candidate).every((key) => ['candidate', 'sdpMid', 'sdpMLineIndex', 'usernameFragment'].includes(key))) return false
    if (typeof candidate.candidate !== 'string' || candidate.candidate.length > 8192) return false
    if (candidate.sdpMid !== undefined && candidate.sdpMid !== null && typeof candidate.sdpMid !== 'string') return false
    if (candidate.sdpMLineIndex !== undefined && candidate.sdpMLineIndex !== null && !Number.isInteger(candidate.sdpMLineIndex)) return false
    return candidate.usernameFragment === undefined
      || candidate.usernameFragment === null
      || typeof candidate.usernameFragment === 'string'
  }

  return false
}

function normalizeMessage(parsed) {
  if (!isOptionalObject(parsed) || typeof parsed.type !== 'string') return { error: 'Invalid message format.' }

  if (parsed.type === 'join' || parsed.type === 'next') {
    if (!isOptionalObject(parsed)
      || !Object.keys(parsed).every((key) => ['type', 'preferences'].includes(key))) {
      return { error: 'Unexpected fields in message.' }
    }
    const preferences = parsed.preferences === undefined
      ? { nearby: false, showLocation: false }
      : parsed.preferences
    if (!isOptionalObject(preferences)
      || !Object.keys(preferences).every((key) => ['nearby', 'country', 'showLocation'].includes(key))
      || typeof preferences.nearby !== 'boolean'
      || (preferences.country !== undefined
        && (typeof preferences.country !== 'string' || !allowedCountryCodes.has(preferences.country)))
      || (preferences.showLocation !== undefined && typeof preferences.showLocation !== 'boolean')) {
      return { error: 'Match preferences are invalid.' }
    }
    return {
      message: {
        type: parsed.type,
        preferences: {
          nearby: preferences.nearby,
          ...(preferences.country === undefined ? {} : { country: preferences.country }),
          showLocation: preferences.showLocation ?? false,
        },
      },
    }
  }

  if (parsed.type === 'leave' || parsed.type === 'block' || parsed.type === 'clear-location') {
    return hasOnlyKeys(parsed, ['type']) ? { message: parsed } : { error: 'Unexpected fields in message.' }
  }

  if (parsed.type === 'signal') {
    return hasOnlyKeys(parsed, ['type', 'signal']) && validateSignal(parsed.signal)
      ? { message: parsed }
      : { error: 'Invalid WebRTC signal.' }
  }

  if (parsed.type === 'chat') {
    if (!isOptionalObject(parsed)
      || !Object.keys(parsed).every((key) => ['type', 'text', 'id'].includes(key))
      || !('type' in parsed)
      || !('text' in parsed)
      || typeof parsed.text !== 'string'
      || (parsed.id !== undefined && getRequestId(parsed) === undefined)) {
      return { error: 'Invalid chat message.' }
    }
    const text = cleanText(parsed.text)
    if (!text || text.length > 1000) return { error: 'Chat messages must contain 1–1000 characters.' }
    return { message: { type: 'chat', text, ...(parsed.id === undefined ? {} : { id: parsed.id }) } }
  }

  if (parsed.type === 'media-state') {
    return hasOnlyKeys(parsed, ['type', 'camera', 'mic'])
      && typeof parsed.camera === 'boolean'
      && typeof parsed.mic === 'boolean'
      ? { message: parsed }
      : { error: 'Media state must contain boolean camera and mic values.' }
  }

  if (parsed.type === 'report') {
    if (!isOptionalObject(parsed) || !Object.keys(parsed).every((key) => ['type', 'reason', 'note'].includes(key))) {
      return { error: 'Invalid report.' }
    }
    if (typeof parsed.reason !== 'string' || !allowedReasons.has(parsed.reason)) return { error: 'Choose a valid report reason.' }
    if (parsed.note !== undefined && typeof parsed.note !== 'string') return { error: 'Report note must be text.' }
    const note = cleanText(parsed.note ?? '')
    if (note.length > 300) return { error: 'Report notes are limited to 300 characters.' }
    return { message: { type: 'report', reason: parsed.reason, note } }
  }

  return { error: 'Unsupported message type.' }
}

export function createSignalServer(options = {}) {
  const port = validPort(options.port ?? Number(process.env.SIGNAL_PORT || process.env.PORT || 3001))
  const host = options.host ?? process.env.SIGNAL_HOST ?? '0.0.0.0'
  const proxySetting = options.trustProxy ?? process.env.TRUST_PROXY ?? 'false'
  if (typeof proxySetting !== 'boolean' && proxySetting !== 'true' && proxySetting !== 'false') {
    throw new TypeError('TRUST_PROXY must be true or false.')
  }
  const trustProxy = proxySetting === true || proxySetting === 'true'
  const maxPerIp = positiveInteger(options.maxPerIp ?? Number(process.env.MAX_PER_IP || 5), 'MAX_PER_IP')
  const maxQueue = positiveInteger(options.maxQueue ?? 1000, 'MAX_QUEUE')
  const allowedOrigins = new Set(options.allowedOrigins ?? parseOrigins(process.env.ALLOWED_ORIGINS || defaultOrigins.join(',')))
  const reportPath = options.reportPath ?? fileURLToPath(new URL('./data/reports.jsonl', import.meta.url))
  const logLevel = options.logLevel ?? process.env.LOG_LEVEL ?? 'info'
  if (!Object.hasOwn(levels, logLevel)) throw new TypeError('LOG_LEVEL must be error, warn, info, or debug.')
  const reportThreshold = positiveInteger(options.reportThreshold ?? 3, 'REPORT_THRESHOLD')
  const reportWindowMs = positiveInteger(options.reportWindowMs ?? 10 * 60 * 1000, 'REPORT_WINDOW_MS')
  const banDurationMs = positiveInteger(options.banDurationMs ?? 10 * 60 * 1000, 'BAN_DURATION_MS')
  const heartbeatMs = positiveInteger(options.heartbeatMs ?? 25_000, 'HEARTBEAT_MS')
  const locationMatchTimeoutMs = positiveInteger(
    options.locationMatchTimeoutMs ?? Number(process.env.LOCATION_MATCH_TIMEOUT_MS || 10_000),
    'LOCATION_MATCH_TIMEOUT_MS',
  )
  const presenceThrottleMs = positiveInteger(
    options.presenceThrottleMs ?? Number(process.env.PRESENCE_THROTTLE_MS || 3_000),
    'PRESENCE_THROTTLE_MS',
  )
  const clients = new Set()
  const waiting = []
  const connectionsByIp = new Map()
  const reportHistoryByIp = new Map()
  const bannedIps = new Map()
  const logThreshold = levels[logLevel] ?? levels.info
  let presenceTimer = null
  let lastPresenceBroadcastAt = 0

  function getCounts() {
    const activePairs = [...clients].filter((socket) => socket.peer && clients.has(socket.peer)).length / 2
    return {
      online: clients.size,
      waiting: waiting.filter((socket) => socket.readyState === WebSocket.OPEN).length,
      activeCalls: activePairs,
    }
  }

  function log(level, event, details = {}) {
    if ((levels[level] ?? levels.info) > logThreshold) return
    const entry = { timestamp: new Date().toISOString(), level, event, ...details }
    console.log(JSON.stringify(entry))
  }

  function send(socket, message) {
    if (socket.readyState !== WebSocket.OPEN) return false
    socket.send(JSON.stringify(message))
    if (message.type === 'presence') socket.lastPresenceOnline = message.online
    return true
  }

  function broadcastPresence() {
    presenceTimer = null
    lastPresenceBroadcastAt = Date.now()
    const { online } = getCounts()
    for (const socket of clients) {
      if (socket.lastPresenceOnline !== online) send(socket, { type: 'presence', online })
    }
  }

  function schedulePresenceBroadcast() {
    const wait = presenceThrottleMs - (Date.now() - lastPresenceBroadcastAt)
    if (wait <= 0) {
      broadcastPresence()
      return
    }
    if (presenceTimer) return
    presenceTimer = setTimeout(broadcastPresence, wait)
    presenceTimer.unref()
  }

  function rejectUpgrade(socket, status, reason) {
    socket.write(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
    socket.destroy()
  }

  function getClientIp(request) {
    if (trustProxy) {
      const forwarded = request.headers['x-forwarded-for']
      if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim()
    }
    return request.socket.remoteAddress || 'unknown'
  }

  function removeFromQueue(socket) {
    const index = waiting.indexOf(socket)
    if (index !== -1) waiting.splice(index, 1)
    if (socket.locationMatchTimer) clearTimeout(socket.locationMatchTimer)
    socket.locationMatchTimer = null
  }

  function unpair(socket, { notifyPeer = true, rememberPair = false } = {}) {
    const peer = socket.peer
    socket.peer = undefined
    if (!peer) return

    peer.peer = undefined
    if (rememberPair) {
      socket.avoidPeerId = peer.id
      peer.avoidPeerId = socket.id
    }
    if (notifyPeer) send(peer, { type: 'peer-left' })
  }

  function unregisterSocket(socket, code) {
    if (!clients.has(socket)) return
    removeFromQueue(socket)
    unpair(socket)
    clients.delete(socket)
    const count = (connectionsByIp.get(socket.clientIp) ?? 1) - 1
    if (count > 0) connectionsByIp.set(socket.clientIp, count)
    else connectionsByIp.delete(socket.clientIp)
    log('info', 'disconnect', { clientId: socket.id, code })
    schedulePresenceBroadcast()
  }

  function isCompatible(first, second) {
    return first !== second
      && first.readyState === WebSocket.OPEN
      && second.readyState === WebSocket.OPEN
      && first.avoidPeerId !== second.id
      && second.avoidPeerId !== first.id
      && !first.blockedPeerIds.has(second.id)
      && !second.blockedPeerIds.has(first.id)
  }

  function nextPair() {
    const queued = waiting.filter((socket) => socket.readyState === WebSocket.OPEN)

    for (let firstIndex = 0; firstIndex < queued.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < queued.length; secondIndex += 1) {
        const first = queued[firstIndex]
        const second = queued[secondIndex]
        if (!isCompatible(first, second)) continue
        const firstFlexible = !first.preferences.nearby || first.nearbyExpired
        const secondFlexible = !second.preferences.nearby || second.nearbyExpired
        if (firstFlexible || secondFlexible) return { first, second, scope: 'anywhere' }
      }
    }

    for (let firstIndex = 0; firstIndex < queued.length; firstIndex += 1) {
      const first = queued[firstIndex]
      if (!first.preferences.nearby || first.nearbyExpired || !first.preferences.country) continue
      for (let secondIndex = firstIndex + 1; secondIndex < queued.length; secondIndex += 1) {
        const second = queued[secondIndex]
        if (second.preferences.nearby && !second.nearbyExpired
          && first.preferences.country === second.preferences.country
          && isCompatible(first, second)) {
          return { first, second, scope: 'country' }
        }
      }
    }
    return null
  }

  function matchWaiting() {
    for (let index = waiting.length - 1; index >= 0; index -= 1) {
      if (waiting[index].readyState !== WebSocket.OPEN) removeFromQueue(waiting[index])
    }

    let pair = nextPair()
    while (pair) {
      const { first, second, scope } = pair
      removeFromQueue(first)
      removeFromQueue(second)
      first.peer = second
      second.peer = first
      first.avoidPeerId = undefined
      second.avoidPeerId = undefined
      const firstInitiates = Math.random() < 0.5
      send(first, { type: 'matched', initiator: firstInitiates })
      send(second, { type: 'matched', initiator: !firstInitiates })
      send(first, { type: 'match-scope', scope })
      send(second, { type: 'match-scope', scope })
      if (first.preferences.showLocation && second.preferences.showLocation) {
        if (second.preferences.country) send(first, { type: 'peer-location', country: second.preferences.country })
        if (first.preferences.country) send(second, { type: 'peer-location', country: first.preferences.country })
      }
      log('info', 'match', { first: first.id, second: second.id })
      pair = nextPair()
    }
  }

  function violation(socket, message, requestId) {
    socket.violations += 1
    send(socket, { type: 'error', message, ...(requestId ? { requestId } : {}) })
    log('warn', 'protocol_violation', { clientId: socket.id, count: socket.violations, message })
    if (socket.violations >= 3) socket.close(1008, 'Repeated invalid requests')
  }

  function withinLimit(socket, key, maxCount, intervalMs, requestId) {
    const now = Date.now()
    const previous = socket.rateLimits.get(key) ?? []
    const recent = previous.filter((timestamp) => now - timestamp < intervalMs)
    if (recent.length >= maxCount) {
      socket.rateLimits.set(key, recent)
      violation(socket, 'You are sending requests too quickly. Please wait and try again.', requestId)
      return false
    }
    recent.push(now)
    socket.rateLimits.set(key, recent)
    return true
  }

  function join(socket, preferences) {
    if (socket.peer || waiting.includes(socket) || socket.readyState !== WebSocket.OPEN) return
    if (waiting.length >= maxQueue) {
      send(socket, { type: 'error', message: 'The waiting queue is full. Please try again later.' })
      return
    }
    socket.preferences = preferences
    socket.nearbyExpired = false
    waiting.push(socket)
    if (preferences.nearby) {
      socket.locationMatchTimer = setTimeout(() => {
        socket.locationMatchTimer = null
        if (!waiting.includes(socket) || socket.readyState !== WebSocket.OPEN) return
        socket.nearbyExpired = true
        matchWaiting()
      }, locationMatchTimeoutMs)
      socket.locationMatchTimer.unref()
    }
    matchWaiting()
  }

  function banIp(ip, now) {
    bannedIps.set(ip, now + banDurationMs)
    for (const socket of clients) {
      if (socket.clientIp !== ip) continue
      removeFromQueue(socket)
      unpair(socket)
      send(socket, { type: 'error', message: 'This network has been temporarily blocked after multiple reports.' })
      socket.close(1008, 'Temporarily blocked')
    }
    log('warn', 'temporary_ip_ban', { durationMs: banDurationMs })
  }

  async function saveReport(socket, message) {
    const target = socket.peer
    if (!target) {
      send(socket, { type: 'error', message: 'Reports are available during a conversation.' })
      return
    }
    if (!withinLimit(socket, 'report', 3, 10 * 60 * 1000)) return

    const record = {
      timestamp: new Date().toISOString(),
      reason: message.reason,
      note: message.note || undefined,
      reporterId: socket.id,
      reportedId: target.id,
    }
    try {
      await mkdir(dirname(reportPath), { recursive: true })
      await appendFile(reportPath, `${JSON.stringify(record)}\n`, 'utf8')
    } catch (error) {
      log('error', 'report_write_failed', { clientId: socket.id, error: error instanceof Error ? error.message : 'unknown error' })
      send(socket, { type: 'error', message: 'The report could not be saved. Please try again later.' })
      return
    }

    log('info', 'report', { reporterId: socket.id, reportedId: target.id, reason: message.reason })
    send(socket, { type: 'report-received' })

    const now = Date.now()
    const reports = (reportHistoryByIp.get(target.clientIp) ?? []).filter((timestamp) => now - timestamp < reportWindowMs)
    reports.push(now)
    reportHistoryByIp.set(target.clientIp, reports)
    if (reports.length >= reportThreshold && target.clientIp !== socket.clientIp) banIp(target.clientIp, now)
  }

  async function handleMessage(socket, raw, isBinary) {
    if (isBinary) {
      violation(socket, 'Binary messages are not supported.')
      return
    }

    let parsed
    try {
      parsed = JSON.parse(raw.toString())
    } catch {
      violation(socket, 'Message must be valid JSON.')
      return
    }
    const normalized = normalizeMessage(parsed)
    if (normalized.error) {
      violation(socket, normalized.error, getRequestId(parsed))
      return
    }
    const message = normalized.message

    if (message.type === 'join' || message.type === 'next') {
      if (!withinLimit(socket, 'join', 5, 10_000)) return
      if (message.type === 'next') {
        removeFromQueue(socket)
        unpair(socket, { rememberPair: true })
      }
      join(socket, message.preferences)
      return
    }

    if (message.type === 'leave') {
      removeFromQueue(socket)
      unpair(socket, { rememberPair: true })
      socket.preferences = { nearby: false, showLocation: false }
      log('info', 'leave', { clientId: socket.id })
      return
    }

    if (message.type === 'clear-location') {
      if (!withinLimit(socket, 'clear-location', 3, 10_000)) return
      socket.preferences = { nearby: false, showLocation: false }
      socket.nearbyExpired = false
      if (socket.locationMatchTimer) clearTimeout(socket.locationMatchTimer)
      socket.locationMatchTimer = null
      if (socket.peer) send(socket.peer, { type: 'peer-location-clear' })
      matchWaiting()
      return
    }

    if (message.type === 'block') {
      if (socket.peer) socket.blockedPeerIds.add(socket.peer.id)
      return
    }

    if (message.type === 'signal') {
      if (!withinLimit(socket, 'signal', 30, 1000)) return
      if (socket.peer) send(socket.peer, { type: 'signal', signal: message.signal })
      return
    }

    if (message.type === 'chat') {
      if (!withinLimit(socket, 'chat', 20, 10_000, message.id)) return
      const peer = socket.peer
      if (!peer || peer.peer !== socket || peer.readyState !== WebSocket.OPEN) {
        log('warn', 'chat_dropped', {
          clientId: socket.id,
          peerId: peer?.id ?? null,
          requestId: message.id ?? null,
          reason: 'no_active_peer',
        })
        send(socket, {
          type: 'error',
          message: 'Message not sent: there is no active conversation.',
          ...(message.id ? { requestId: message.id } : {}),
        })
        return
      }
      const relayed = send(peer, {
        type: 'chat',
        text: message.text,
        ...(message.id ? { id: message.id } : {}),
      })
      if (!relayed) {
        log('warn', 'chat_dropped', {
          clientId: socket.id,
          peerId: peer.id,
          requestId: message.id ?? null,
          reason: 'peer_socket_not_open',
        })
        send(socket, {
          type: 'error',
          message: 'Message not sent: the other person disconnected.',
          ...(message.id ? { requestId: message.id } : {}),
        })
        return
      }
      log('info', 'chat_relayed', {
        clientId: socket.id,
        peerId: peer.id,
        requestId: message.id ?? null,
        textLength: message.text.length,
      })
      if (message.id) send(socket, { type: 'chat-sent', id: message.id })
      return
    }

    if (message.type === 'media-state') {
      if (!withinLimit(socket, 'media-state', 20, 10_000)) return
      const peer = socket.peer
      if (!peer || peer.peer !== socket || peer.readyState !== WebSocket.OPEN) {
        log('warn', 'media_state_dropped', {
          clientId: socket.id,
          peerId: peer?.id ?? null,
          reason: 'no_active_peer',
        })
        send(socket, { type: 'error', message: 'Media state could not be sent: there is no active conversation.' })
        return
      }
      if (!send(peer, { type: 'media-state', camera: message.camera, mic: message.mic })) {
        log('warn', 'media_state_dropped', {
          clientId: socket.id,
          peerId: peer.id,
          reason: 'peer_socket_not_open',
        })
        send(socket, { type: 'error', message: 'Media state could not be sent: the other person disconnected.' })
        return
      }
      log('info', 'media_state_relayed', {
        clientId: socket.id,
        peerId: peer.id,
        camera: message.camera,
        mic: message.mic,
      })
      return
    }

    if (message.type === 'report') await saveReport(socket, message)
  }

  const httpServer = createServer((request, response) => {
    const origin = request.headers.origin
    let pathname
    try {
      pathname = new URL(request.url ?? '/', 'http://localhost').pathname
    } catch {
      response.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
      response.end(JSON.stringify({ error: 'Invalid request path' }))
      return
    }

    if (pathname === '/presence') {
      if (typeof origin === 'string' && !allowedOrigins.has(origin)) {
        response.writeHead(403, { 'content-type': 'application/json; charset=utf-8', vary: 'Origin' })
        response.end(JSON.stringify({ error: 'Origin not allowed' }))
        return
      }
      if (request.method === 'OPTIONS') {
        response.writeHead(204, {
          ...(typeof origin === 'string' ? { 'access-control-allow-origin': origin } : {}),
          'access-control-allow-methods': 'GET, OPTIONS',
          'access-control-max-age': '600',
          'cache-control': 'no-store',
          vary: 'Origin',
        })
        response.end()
        return
      }
      if (request.method !== 'GET') {
        response.writeHead(405, { 'content-type': 'application/json; charset=utf-8', allow: 'GET, OPTIONS' })
        response.end(JSON.stringify({ error: 'Method not allowed' }))
        return
      }
      response.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'public, max-age=3',
        ...(typeof origin === 'string' ? { 'access-control-allow-origin': origin } : {}),
        vary: 'Origin',
      })
      response.end(JSON.stringify(getCounts()))
      return
    }

    if (request.method === 'GET' && pathname === '/health') {
      const counts = getCounts()
      response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      response.end(JSON.stringify({
        uptimeSeconds: Math.floor(process.uptime()),
        connected: counts.online,
        online: counts.online,
        waiting: counts.waiting,
        activeCalls: counts.activeCalls,
      }))
      return
    }
    response.writeHead(404, { 'content-type': 'application/json; charset=utf-8' })
    response.end(JSON.stringify({ error: 'Not found' }))
  })

  const webSocketServer = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024 })
  httpServer.on('upgrade', (request, socket, head) => {
    let pathname
    try {
      pathname = new URL(request.url ?? '/', 'http://localhost').pathname
    } catch {
      rejectUpgrade(socket, 400, 'Bad Request')
      return
    }
    if (pathname !== '/signal') {
      rejectUpgrade(socket, 404, 'Not Found')
      return
    }

    const origin = request.headers.origin
    if (typeof origin !== 'string' || !allowedOrigins.has(origin)) {
      rejectUpgrade(socket, 403, 'Forbidden')
      log('warn', 'origin_rejected', { origin: typeof origin === 'string' ? origin : 'missing' })
      return
    }

    const clientIp = getClientIp(request)
    const bannedUntil = bannedIps.get(clientIp) ?? 0
    if (bannedUntil > Date.now()) {
      rejectUpgrade(socket, 403, 'Forbidden')
      return
    }
    if (bannedUntil) bannedIps.delete(clientIp)
    if ((connectionsByIp.get(clientIp) ?? 0) >= maxPerIp) {
      rejectUpgrade(socket, 429, 'Too Many Requests')
      return
    }

    webSocketServer.handleUpgrade(request, socket, head, (client) => {
      webSocketServer.emit('connection', client, request)
    })
  })

  webSocketServer.on('connection', (socket, request) => {
    socket.id = randomUUID()
    socket.clientIp = getClientIp(request)
    socket.isAlive = true
    socket.violations = 0
    socket.rateLimits = new Map()
    socket.blockedPeerIds = new Set()
    clients.add(socket)
    connectionsByIp.set(socket.clientIp, (connectionsByIp.get(socket.clientIp) ?? 0) + 1)
    log('info', 'connect', { clientId: socket.id })
    send(socket, { type: 'presence', online: clients.size })
    schedulePresenceBroadcast()

    socket.on('pong', () => { socket.isAlive = true })
    socket.on('message', (raw, isBinary) => {
      void handleMessage(socket, raw, isBinary).catch((error) => {
        log('error', 'message_handler_failed', { clientId: socket.id, error: error instanceof Error ? error.message : 'unknown error' })
        send(socket, { type: 'error', message: 'The server could not process that message.' })
      })
    })
    socket.on('error', (error) => {
      log('warn', 'socket_error', { clientId: socket.id, error: error.message })
    })
    socket.on('close', (code) => {
      unregisterSocket(socket, code)
    })
  })

  webSocketServer.on('error', (error) => log('error', 'websocket_server_error', { error: error.message }))
  httpServer.on('error', (error) => log('error', 'http_server_error', { error: error.message }))

  const heartbeat = setInterval(() => {
    for (const socket of webSocketServer.clients) {
      if (!socket.isAlive) {
        unregisterSocket(socket, 'heartbeat_timeout')
        socket.terminate()
        continue
      }
      socket.isAlive = false
      socket.ping()
    }
  }, heartbeatMs)
  heartbeat.unref()

  const ready = new Promise((resolve, reject) => {
    const handleError = (error) => {
      httpServer.off('listening', handleListening)
      reject(error)
    }
    const handleListening = () => {
      httpServer.off('error', handleError)
      log('info', 'listening', { host, port: httpServer.address().port })
      resolve()
    }
    httpServer.once('error', handleError)
    httpServer.once('listening', handleListening)
    httpServer.listen(port, host)
  })

  async function close() {
    clearInterval(heartbeat)
    if (presenceTimer) clearTimeout(presenceTimer)
    for (const socket of clients) {
      if (socket.locationMatchTimer) clearTimeout(socket.locationMatchTimer)
    }
    for (const socket of webSocketServer.clients) socket.close(1001, 'Server shutting down')
    await new Promise((resolve, reject) => {
      webSocketServer.close((error) => error ? reject(error) : resolve())
    })
    if (httpServer.listening) {
      await new Promise((resolve, reject) => {
        httpServer.close((error) => error ? reject(error) : resolve())
      })
    }
  }

  return { httpServer, webSocketServer, ready, close }
}

async function main() {
  const service = createSignalServer()
  try {
    await service.ready
  } catch (error) {
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'error',
      event: 'startup_failed',
      error: error instanceof Error ? error.message : 'unknown error',
    }))
    process.exitCode = 1
    return
  }

  let shuttingDown = false
  const shutdown = async (signal) => {
    if (shuttingDown) return
    shuttingDown = true
    console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: 'info', event: 'shutdown', signal }))
    try {
      await service.close()
    } catch (error) {
      console.error(JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        event: 'shutdown_failed',
        error: error instanceof Error ? error.message : 'unknown error',
      }))
      process.exitCode = 1
    }
  }
  process.once('SIGINT', () => { void shutdown('SIGINT') })
  process.once('SIGTERM', () => { void shutdown('SIGTERM') })
}

const isEntryPoint = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url

if (isEntryPoint) void main()
