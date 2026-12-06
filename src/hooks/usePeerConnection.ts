import { useCallback, useEffect, useRef, useState } from 'react'
import type { SignalPayload } from '../types'

export type PeerStatus = 'idle' | 'connecting' | 'connected' | 'error'

function getIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }]
  const urls = import.meta.env.VITE_TURN_URL?.split(',').map((url) => url.trim()).filter(Boolean) ?? []
  const username = import.meta.env.VITE_TURN_USERNAME
  const credential = import.meta.env.VITE_TURN_CREDENTIAL

  if (urls.length && username && credential) servers.push({ urls, username, credential })
  return servers
}

export function usePeerConnection(
  localStream: MediaStream | null,
  sendSignal: (signal: SignalPayload) => boolean,
) {
  const peerRef = useRef<RTCPeerConnection | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const candidatesRef = useRef<RTCIceCandidateInit[]>([])
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [status, setStatus] = useState<PeerStatus>('idle')
  const [error, setError] = useState('')

  const clearTimeoutHandle = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = null
  }, [])

  const close = useCallback(() => {
    clearTimeoutHandle()
    peerRef.current?.close()
    peerRef.current = null
    candidatesRef.current = []
    setRemoteStream(null)
    setStatus('idle')
  }, [clearTimeoutHandle])

  const fail = useCallback((message: string, peer?: RTCPeerConnection) => {
    clearTimeoutHandle()
    if (peer && peerRef.current !== peer) return
    peerRef.current?.close()
    peerRef.current = null
    candidatesRef.current = []
    setRemoteStream(null)
    setError(message)
    setStatus('error')
  }, [clearTimeoutHandle])

  const connect = useCallback(async (initiator: boolean) => {
    close()
    setError('')
    setStatus('connecting')
    const peer = new RTCPeerConnection({ iceServers: getIceServers() })
    peerRef.current = peer
    localStream?.getTracks().forEach((track) => peer.addTrack(track, localStream))
    const armConnectionTimeout = (message: string) => {
      clearTimeoutHandle()
      timeoutRef.current = setTimeout(() => {
        if (peerRef.current === peer && peer.connectionState !== 'connected') fail(message, peer)
      }, 20_000)
    }

    peer.ontrack = (event) => {
      const nextStream = event.streams[0] ?? new MediaStream([event.track])
      setRemoteStream(nextStream)
    }
    peer.onicecandidate = (event) => {
      if (event.candidate) sendSignal({ candidate: event.candidate.toJSON() })
    }
    peer.onconnectionstatechange = () => {
      if (peerRef.current !== peer) return
      if (peer.connectionState === 'connected') {
        clearTimeoutHandle()
        setStatus('connected')
      } else if (peer.connectionState === 'failed') {
        fail('The direct video connection failed. Check both devices’ network access or configure TURN.', peer)
      } else if (peer.connectionState === 'disconnected') {
        setStatus('connecting')
        armConnectionTimeout('The video connection was interrupted. Try another match or check network access.')
      }
    }

    armConnectionTimeout('The video connection timed out. Try another match or check network access.')

    if (initiator) {
      try {
        const offer = await peer.createOffer()
        await peer.setLocalDescription(offer)
        if (!sendSignal({ description: peer.localDescription! })) throw new Error('Signaling service is unavailable.')
      } catch (cause) {
        fail(cause instanceof Error ? cause.message : 'Could not start the video connection.', peer)
      }
    }
  }, [clearTimeoutHandle, close, fail, localStream, sendSignal])

  const handleSignal = useCallback(async (signal: SignalPayload) => {
    const peer = peerRef.current
    if (!peer) return

    try {
      if ('description' in signal) {
        await peer.setRemoteDescription(signal.description)
        if (signal.description.type === 'offer') {
          const answer = await peer.createAnswer()
          await peer.setLocalDescription(answer)
          if (!sendSignal({ description: peer.localDescription! })) throw new Error('Signaling service is unavailable.')
        }
        for (const candidate of candidatesRef.current) await peer.addIceCandidate(candidate)
        candidatesRef.current = []
      } else if (peer.remoteDescription) {
        await peer.addIceCandidate(signal.candidate)
      } else {
        candidatesRef.current.push(signal.candidate)
      }
    } catch (cause) {
      fail(cause instanceof Error ? `WebRTC signaling failed: ${cause.message}` : 'WebRTC signaling failed.', peer)
    }
  }, [fail, sendSignal])

  const replaceLocalTracks = useCallback(async (nextStream: MediaStream) => {
    const peer = peerRef.current
    if (!peer) return

    const senders = peer.getSenders()
    const tracks = nextStream.getTracks()
    await Promise.all(tracks.map(async (track) => {
      const sender = senders.find((item) => item.track?.kind === track.kind)
      if (!sender) throw new Error(`No active ${track.kind} sender is available.`)
      await sender.replaceTrack(track)
    }))
  }, [])

  useEffect(() => () => {
    clearTimeoutHandle()
    peerRef.current?.close()
    peerRef.current = null
  }, [clearTimeoutHandle])

  return { remoteStream, status, error, connect, handleSignal, close, replaceLocalTracks }
}
