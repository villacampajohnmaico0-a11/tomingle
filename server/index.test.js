import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import WebSocket from 'ws'
import { createSignalServer } from './index.js'

const origin = 'https://tomingle.test'

async function createTestService(t, options = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'tomingle-signal-'))
  const service = createSignalServer({
    host: '127.0.0.1',
    port: 0,
    allowedOrigins: [origin],
    reportPath: path.join(directory, 'reports.jsonl'),
    heartbeatMs: 60_000,
    ...options,
  })
  await service.ready
  const address = service.httpServer.address()
  assert(address && typeof address !== 'string')

  t.after(async () => {
    await service.close()
    await rm(directory, { recursive: true, force: true })
  })

  return { service, url: `ws://127.0.0.1:${address.port}/signal`, directory }
}

function openClient(url, headers = { Origin: origin }) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url, { headers })
    socket.once('open', () => resolve(socket))
    socket.once('error', reject)
  })
}

function nextMessage(socket, predicate, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off('message', handleMessage)
      reject(new Error('Timed out waiting for a WebSocket message.'))
    }, timeoutMs)
    const handleMessage = (data) => {
      const message = JSON.parse(data.toString())
      if (!predicate(message)) return
      clearTimeout(timeout)
      socket.off('message', handleMessage)
      resolve(message)
    }
    socket.on('message', handleMessage)
  })
}

function nextMatchedClient(sockets, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    const listeners = new Map()
    const timeout = setTimeout(() => {
      for (const [socket, listener] of listeners) socket.off('message', listener)
      reject(new Error('Timed out waiting for a match.'))
    }, timeoutMs)
    for (const socket of sockets) {
      const listener = (data) => {
        const message = JSON.parse(data.toString())
        if (message.type !== 'matched') return
        clearTimeout(timeout)
        for (const [client, handler] of listeners) client.off('message', handler)
        resolve({ socket, message })
      }
      listeners.set(socket, listener)
      socket.on('message', listener)
    }
  })
}

function rejectedStatus(url, headers) {
  return new Promise((resolve, reject) => {
    const client = new WebSocket(url, { headers })
    client.once('unexpected-response', (_request, response) => {
      const status = response.statusCode
      response.destroy()
      resolve(status)
    })
    client.once('error', (error) => {
      const match = error.message.match(/Unexpected server response: (\d+)/)
      if (match) resolve(Number(match[1]))
      else reject(error)
    })
  })
}

test('matches two clients and relays signal, bidirectional chat, media state, and peer-left', async (t) => {
  const { url } = await createTestService(t)
  const first = await openClient(url)
  const second = await openClient(url)
  t.after(() => {
    first.close()
    second.close()
  })

  const firstMatch = nextMessage(first, (message) => message.type === 'matched')
  const secondMatch = nextMessage(second, (message) => message.type === 'matched')
  first.send(JSON.stringify({ type: 'join' }))
  second.send(JSON.stringify({ type: 'join' }))
  const [firstResult, secondResult] = await Promise.all([firstMatch, secondMatch])
  assert.notEqual(firstResult.initiator, secondResult.initiator)

  const receivedSignal = nextMessage(second, (message) => message.type === 'signal')
  first.send(JSON.stringify({ type: 'signal', signal: { description: { type: 'offer', sdp: 'v=0' } } }))
  assert.deepEqual(await receivedSignal, {
    type: 'signal',
    signal: { description: { type: 'offer', sdp: 'v=0' } },
  })

  const receivedChat = nextMessage(second, (message) => message.type === 'chat')
  const firstChatAck = nextMessage(first, (message) => message.type === 'chat-sent')
  first.send(JSON.stringify({ type: 'chat', id: 'first-message', text: 'Hello there' }))
  assert.deepEqual(await receivedChat, { type: 'chat', id: 'first-message', text: 'Hello there' })
  assert.deepEqual(await firstChatAck, { type: 'chat-sent', id: 'first-message' })

  const receivedReply = nextMessage(first, (message) => message.type === 'chat')
  const secondChatAck = nextMessage(second, (message) => message.type === 'chat-sent')
  second.send(JSON.stringify({ type: 'chat', id: 'second-message', text: 'Hello back' }))
  assert.deepEqual(await receivedReply, { type: 'chat', id: 'second-message', text: 'Hello back' })
  assert.deepEqual(await secondChatAck, { type: 'chat-sent', id: 'second-message' })

  const receivedMediaState = nextMessage(second, (message) => message.type === 'media-state')
  first.send(JSON.stringify({ type: 'media-state', camera: false, mic: true }))
  assert.deepEqual(await receivedMediaState, { type: 'media-state', camera: false, mic: true })

  const reverseMediaState = nextMessage(first, (message) => message.type === 'media-state')
  second.send(JSON.stringify({ type: 'media-state', camera: true, mic: false }))
  assert.deepEqual(await reverseMediaState, { type: 'media-state', camera: true, mic: false })

  const leftNotice = nextMessage(second, (message) => message.type === 'peer-left')
  first.close()
  await leftNotice
})

test('rejects invalid and oversized protocol messages', async (t) => {
  const { url } = await createTestService(t)
  const client = await openClient(url)
  t.after(() => client.close())

  const invalidMessage = nextMessage(client, (message) => message.type === 'error')
  client.send(JSON.stringify({ type: 'unknown' }))
  assert.match((await invalidMessage).message, /Unsupported message type/)

  const invalidSignal = nextMessage(client, (message) => message.type === 'error')
  client.send(JSON.stringify({ type: 'signal', signal: { description: { type: 'offer', sdp: 'ok', extra: true } } }))
  assert.match((await invalidSignal).message, /Invalid WebRTC signal/)

  const policyClose = new Promise((resolve, reject) => {
    client.once('close', (code) => resolve(code))
    client.once('error', reject)
  })

  client.send(JSON.stringify({ type: 'join', unexpected: true }))
  assert.equal(await policyClose, 1008)

  const invalidMediaClient = await openClient(url)
  t.after(() => invalidMediaClient.close())
  const invalidMediaState = nextMessage(invalidMediaClient, (message) => message.type === 'error')
  invalidMediaClient.send(JSON.stringify({ type: 'media-state', camera: 'off', mic: false }))
  assert.match((await invalidMediaState).message, /boolean camera and mic/)

  const oversizedClient = await openClient(url)
  t.after(() => oversizedClient.close())
  const oversizedClose = new Promise((resolve, reject) => {
    oversizedClient.once('close', (code) => resolve(code))
    oversizedClient.once('error', reject)
  })
  oversizedClient.send('x'.repeat(33 * 1024))
  assert.equal(await oversizedClose, 1009)
})

test('reports chat as not sent when the sender has no active peer', async (t) => {
  const { url } = await createTestService(t)
  const client = await openClient(url)
  t.after(() => client.close())

  const error = nextMessage(client, (message) => message.type === 'error')
  client.send(JSON.stringify({ type: 'chat', id: 'orphan-message', text: 'Hello' }))
  assert.deepEqual(await error, {
    type: 'error',
    message: 'Message not sent: there is no active conversation.',
    requestId: 'orphan-message',
  })
})

test('limits chat rate and reports the limit to the sender', async (t) => {
  const { url } = await createTestService(t)
  const first = await openClient(url)
  const second = await openClient(url)
  t.after(() => {
    first.close()
    second.close()
  })
  const firstMatch = nextMessage(first, (message) => message.type === 'matched')
  const secondMatch = nextMessage(second, (message) => message.type === 'matched')
  first.send(JSON.stringify({ type: 'join' }))
  second.send(JSON.stringify({ type: 'join' }))
  await Promise.all([firstMatch, secondMatch])

  const rateError = nextMessage(first, (message) => message.type === 'error')
  for (let count = 0; count < 21; count += 1) {
    first.send(JSON.stringify({ type: 'chat', text: `message ${count}` }))
  }
  assert.match((await rateError).message, /too quickly/)
})

test('stores reports without chat or media content', async (t) => {
  const { url, directory } = await createTestService(t)
  const first = await openClient(url)
  const second = await openClient(url)
  t.after(() => {
    first.close()
    second.close()
  })
  const firstMatch = nextMessage(first, (message) => message.type === 'matched')
  const secondMatch = nextMessage(second, (message) => message.type === 'matched')
  first.send(JSON.stringify({ type: 'join' }))
  second.send(JSON.stringify({ type: 'join' }))
  await Promise.all([firstMatch, secondMatch])

  const reportAck = nextMessage(first, (message) => message.type === 'report-received')
  first.send(JSON.stringify({ type: 'report', reason: 'spam', note: 'Repeated unsolicited links' }))
  await reportAck

  const content = await readFile(path.join(directory, 'reports.jsonl'), 'utf8')
  const [report] = content.trim().split('\n').map((line) => JSON.parse(line))
  assert.equal(report.reason, 'spam')
  assert.equal(report.note, 'Repeated unsolicited links')
  assert.equal(typeof report.reporterId, 'string')
  assert.equal(typeof report.reportedId, 'string')
  assert.equal('chat' in report, false)
  assert.equal('media' in report, false)
})

test('block and next do not immediately rematch the blocked pair', async (t) => {
  const { url } = await createTestService(t)
  const first = await openClient(url)
  const second = await openClient(url)
  const third = await openClient(url)
  t.after(() => {
    first.close()
    second.close()
    third.close()
  })

  const firstMatch = nextMessage(first, (message) => message.type === 'matched')
  const secondMatch = nextMessage(second, (message) => message.type === 'matched')
  first.send(JSON.stringify({ type: 'join' }))
  second.send(JSON.stringify({ type: 'join' }))
  await Promise.all([firstMatch, secondMatch])

  const peerLeft = nextMessage(second, (message) => message.type === 'peer-left')
  first.send(JSON.stringify({ type: 'block' }))
  first.send(JSON.stringify({ type: 'next' }))
  await peerLeft
  second.send(JSON.stringify({ type: 'join' }))

  const thirdMatch = nextMessage(third, (message) => message.type === 'matched')
  const remainingMatch = nextMatchedClient([first, second])
  third.send(JSON.stringify({ type: 'join' }))
  await thirdMatch
  const result = await remainingMatch
  assert.ok(result.socket === first || result.socket === second)
})

test('temporarily bans an IP after repeated reports and enforces per-IP limits', async (t) => {
  const { url } = await createTestService(t, { trustProxy: true })
  const reporterHeaders = { Origin: origin, 'X-Forwarded-For': '198.51.100.10' }
  const targetHeaders = { Origin: origin, 'X-Forwarded-For': '198.51.100.20' }
  const reporter = await openClient(url, reporterHeaders)
  const target = await openClient(url, targetHeaders)
  t.after(() => {
    reporter.close()
    target.close()
  })
  const reporterMatch = nextMessage(reporter, (message) => message.type === 'matched')
  const targetMatch = nextMessage(target, (message) => message.type === 'matched')
  reporter.send(JSON.stringify({ type: 'join' }))
  target.send(JSON.stringify({ type: 'join' }))
  await Promise.all([reporterMatch, targetMatch])

  const targetClose = new Promise((resolve) => target.once('close', resolve))
  for (let count = 0; count < 3; count += 1) {
    const acknowledged = nextMessage(reporter, (message) => message.type === 'report-received')
    reporter.send(JSON.stringify({ type: 'report', reason: 'spam' }))
    await acknowledged
  }
  await targetClose
  assert.equal(await rejectedStatus(url, targetHeaders), 403)

  const limited = await createTestService(t, { trustProxy: true, maxPerIp: 1 })
  const firstConnection = await openClient(limited.url, reporterHeaders)
  t.after(() => firstConnection.close())
  assert.equal(await rejectedStatus(limited.url, reporterHeaders), 429)
})

test('serves a health endpoint and rejects an unlisted origin', async (t) => {
  const { service, url } = await createTestService(t)
  const address = service.httpServer.address()
  assert(address && typeof address !== 'string')

  const health = await fetch(`http://127.0.0.1:${address.port}/health`)
  assert.equal(health.status, 200)
  const healthBody = await health.json()
  assert.equal(typeof healthBody.uptimeSeconds, 'number')
  assert.equal(healthBody.connected, 0)
  assert.equal(healthBody.waiting, 0)

  await new Promise((resolve, reject) => {
    const client = new WebSocket(url, { headers: { Origin: 'https://not-allowed.test' } })
    client.once('unexpected-response', (_request, response) => {
      assert.equal(response.statusCode, 403)
      response.destroy()
      resolve()
    })
    client.once('error', (error) => {
      if (error.message.includes('Unexpected server response: 403')) resolve()
      else reject(error)
    })
  })

  test('rejects invalid server configuration instead of silently weakening limits', () => {
    assert.throws(() => createSignalServer({ port: 0, maxPerIp: 0 }), /MAX_PER_IP must be a positive integer/)
    assert.throws(() => createSignalServer({ port: 0, logLevel: 'verbose' }), /LOG_LEVEL must be/)
    assert.throws(() => createSignalServer({ port: 0, trustProxy: 'yes' }), /TRUST_PROXY must be/)
  })
})
