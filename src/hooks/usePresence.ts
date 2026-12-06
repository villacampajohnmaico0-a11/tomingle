import { useEffect, useState } from 'react'

function getPresenceUrl(): string | null {
  const configuredUrl = import.meta.env.VITE_SIGNAL_URL?.trim()
  if (!configuredUrl) return import.meta.env.PROD ? null : `${window.location.origin}/presence`

  try {
    const endpoint = new URL(configuredUrl)
    if (endpoint.protocol === 'wss:') endpoint.protocol = 'https:'
    else if (endpoint.protocol === 'ws:') endpoint.protocol = 'http:'
    else if (endpoint.protocol !== 'https:' && endpoint.protocol !== 'http:') return null
    endpoint.pathname = '/presence'
    endpoint.search = ''
    endpoint.hash = ''
    return endpoint.toString()
  } catch {
    return null
  }
}

export function usePresence(): number | null {
  const [online, setOnline] = useState<number | null>(null)

  useEffect(() => {
    const endpoint = getPresenceUrl()
    if (!endpoint) return

    let active = true
    let timer: number | undefined
    let controller: AbortController | null = null

    const loadPresence = async () => {
      controller = new AbortController()
      try {
        const response = await fetch(endpoint, { signal: controller.signal })
        if (!response.ok) throw new Error(`Presence request failed: ${response.status}`)
        const payload: unknown = await response.json()
        if (!payload || typeof payload !== 'object' || !('online' in payload)
          || typeof payload.online !== 'number'
          || !Number.isSafeInteger(payload.online)
          || payload.online < 0) {
          throw new Error('Presence response was invalid.')
        }
        if (active) setOnline(payload.online)
      } catch {
        if (active) setOnline(null)
      } finally {
        if (active) timer = window.setTimeout(() => { void loadPresence() }, 5000)
      }
    }

    void loadPresence()
    return () => {
      active = false
      controller?.abort()
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [])

  return online
}
