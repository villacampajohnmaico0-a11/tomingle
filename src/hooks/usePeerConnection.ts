import { useCallback, useEffect, useRef, useState } from 'react'
import type { SignalPayload } from '../types'

export type PeerStatus = 'idle' | 'connecting' | 'connected' | 'error'

function logWebRtc(event: string, details: Record<string, unknown>) {
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1') {
    console.info('[Tomingle WebRTC]', event, details)
  }
}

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
  const statsTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const candidatesRef = useRef<RTCIceCandidateInit[]>([])
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [status, setStatus] = useState<PeerStatus>('idle')
  const [error, setError] = useState('')

  const clearTimeoutHandle = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = null
  }, [])

  const clearStatsTimer = useCallback(() => {
    if (statsTimerRef.current) clearInterval(statsTimerRef.current)
    statsTimerRef.current = null
  }, [])

  const close = useCallback(() => {
    clearTimeoutHandle()
    clearStatsTimer()
    peerRef.current?.close()
    peerRef.current = null
    candidatesRef.current = []
    setRemoteStream(null)
    setStatus('idle')
  }, [clearStatsTimer, clearTimeoutHandle])

  const fail = useCallback((message: string, peer?: RTCPeerConnection) => {
    clearTimeoutHandle()
    if (peer && peerRef.current !== peer) return
    clearStatsTimer()
    peerRef.current?.close()
    peerRef.current = null
    candidatesRef.current = []
    setRemoteStream(null)
    setError(message)
    setStatus('error')
  }, [clearStatsTimer, clearTimeoutHandle])

  const connect = useCallback(async (initiator: boolean) => {
    if (peerRef.current && peerRef.current.signalingState !== 'closed') {
      logWebRtc('ignored duplicate match for active peer', {
        connectionState: peerRef.current.connectionState,
        signalingState: peerRef.current.signalingState,
      })
      return
    }

    close()
    setError('')
    setStatus('connecting')
    const peer = new RTCPeerConnection({ iceServers: getIceServers() })
    peerRef.current = peer
    localStream?.getTracks().forEach((track) => peer.addTrack(track, localStream))
    logWebRtc('peer created', {
      initiator,
      localTracks: peer.getSenders().map(({ track }) => ({
        kind: track?.kind,
        readyState: track?.readyState,
        enabled: track?.enabled,
      })),
      iceServersConfigured: getIceServers().length,
    })
    const armConnectionTimeout = (message: string) => {
      clearTimeoutHandle()
      timeoutRef.current = setTimeout(() => {
        if (peerRef.current === peer && peer.connectionState !== 'connected') fail(message, peer)
      }, 20_000)
    }

    peer.ontrack = (event) => {
      const nextStream = event.streams[0] ?? new MediaStream([event.track])
      logWebRtc('remote track received', {
        kind: event.track.kind,
        readyState: event.track.readyState,
        muted: event.track.muted,
        streamCount: event.streams.length,
        streamTracks: nextStream.getTracks().map((track) => ({
          kind: track.kind,
          readyState: track.readyState,
          muted: track.muted,
          enabled: track.enabled,
        })),
      })
      setRemoteStream(nextStream)
    }
    peer.onicecandidate = (event) => {
      if (event.candidate) sendSignal({ candidate: event.candidate.toJSON() })
    }
    peer.oniceconnectionstatechange = () => {
      logWebRtc('ICE connection state changed', {
        iceConnectionState: peer.iceConnectionState,
        connectionState: peer.connectionState,
        signalingState: peer.signalingState,
      })
    }
    peer.onconnectionstatechange = () => {
      if (peerRef.current !== peer) return
      logWebRtc('connection state changed', {
        iceConnectionState: peer.iceConnectionState,
        connectionState: peer.connectionState,
        signalingState: peer.signalingState,
      })
      if (peer.connectionState === 'connected') {
        clearTimeoutHandle()
        setStatus('connected')
        clearStatsTimer()
        statsTimerRef.current = setInterval(() => {
          void peer.getStats().then((report) => {
            if (peerRef.current !== peer) return
            const stats = Array.from(report.values())
            const inboundVideo = stats.find((stat) => (
              stat.type === 'inbound-rtp'
              && 'kind' in stat
              && stat.kind === 'video'
            )) as RTCInboundRtpStreamStats | undefined
            const inboundAudio = stats.find((stat) => (
              stat.type === 'inbound-rtp'
              && 'kind' in stat
              && stat.kind === 'audio'
            )) as RTCInboundRtpStreamStats | undefined
            const outboundVideo = stats.find((stat) => (
              stat.type === 'outbound-rtp'
              && 'kind' in stat
              && stat.kind === 'video'
            )) as RTCOutboundRtpStreamStats | undefined
            const selectedPairId = stats.find((stat) => (
              stat.type === 'transport'
              && 'selectedCandidatePairId' in stat
              && typeof stat.selectedCandidatePairId === 'string'
            ))
            const selectedPair = (selectedPairId && 'selectedCandidatePairId' in selectedPairId
              ? report.get(selectedPairId.selectedCandidatePairId as string)
              : undefined) as RTCIceCandidatePairStats | undefined
              ?? stats.find((stat) => (
              stat.type === 'candidate-pair'
              && 'selected' in stat
              && (
                stat.selected === true
                || ('nominated' in stat && stat.nominated === true && stat.state === 'succeeded')
              )
            )) as RTCIceCandidatePairStats | undefined
            const localCandidate = selectedPair
              ? report.get(selectedPair.localCandidateId) as (RTCStats & { candidateType?: string }) | undefined
              : undefined
            const remoteCandidate = selectedPair
              ? report.get(selectedPair.remoteCandidateId) as (RTCStats & { candidateType?: string }) | undefined
              : undefined

            logWebRtc('connected media stats', {
              iceConnectionState: peer.iceConnectionState,
              connectionState: peer.connectionState,
              candidatePair: selectedPair
                ? `${localCandidate?.candidateType ?? 'unknown'} -> ${remoteCandidate?.candidateType ?? 'unknown'}`
                : 'not selected',
              inboundVideo: inboundVideo ? {
                bytesReceived: inboundVideo.bytesReceived,
                framesReceived: inboundVideo.framesReceived,
                framesDecoded: inboundVideo.framesDecoded,
              } : null,
              inboundAudio: inboundAudio ? {
                bytesReceived: inboundAudio.bytesReceived,
                packetsReceived: inboundAudio.packetsReceived,
              } : null,
              outboundVideo: outboundVideo ? {
                bytesSent: outboundVideo.bytesSent,
                framesSent: outboundVideo.framesSent,
              } : null,
            })
          }).catch((error: unknown) => {
            logWebRtc('getStats failed', { error: error instanceof Error ? error.message : String(error) })
          })
        }, 2000)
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
        logWebRtc('creating offer', {
          localTracks: peer.getSenders().map(({ track }) => track?.kind),
        })
        const offer = await peer.createOffer()
        await peer.setLocalDescription(offer)
        if (!sendSignal({ description: peer.localDescription! })) throw new Error('Signaling service is unavailable.')
      } catch (cause) {
        fail(cause instanceof Error ? cause.message : 'Could not start the video connection.', peer)
      }
    }
  }, [clearStatsTimer, clearTimeoutHandle, close, fail, localStream, sendSignal])

  const handleSignal = useCallback(async (signal: SignalPayload) => {
    const peer = peerRef.current
    if (!peer) return

    try {
      if ('description' in signal) {
        await peer.setRemoteDescription(signal.description)
        if (signal.description.type === 'offer') {
          logWebRtc('creating answer', {
            localTracks: peer.getSenders().map(({ track }) => track?.kind),
          })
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
    clearStatsTimer()
    peerRef.current?.close()
    peerRef.current = null
  }, [clearStatsTimer, clearTimeoutHandle])

  return { remoteStream, status, error, connect, handleSignal, close, replaceLocalTracks }
}
