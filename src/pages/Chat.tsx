import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle,
  Flag,
  Maximize,
  MessageCircle,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Settings,
  SkipForward,
  Users,
  UserRound,
  Video,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type TouchEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { ConnectionStatus, type ConnectionState } from '../components/ConnectionStatus'
import { Logo } from '../components/Logo'
import { Modal } from '../components/Modal'
import { useMedia } from '../hooks/useMedia'
import { usePeerConnection } from '../hooks/usePeerConnection'
import { useSignaling, type SignalingStatus } from '../hooks/useSignaling'
import type { ChatMessage, ReportReason, ServerMessage } from '../types'

const reportReasons: { value: ReportReason; label: string }[] = [
  { value: 'inappropriate', label: 'Inappropriate behavior' },
  { value: 'spam', label: 'Spam or scam' },
  { value: 'underage', label: 'Underage user' },
  { value: 'harassment', label: 'Harassment or threats' },
  { value: 'other', label: 'Other concern' },
]
const mobileLayoutQuery = '(max-width: 48rem), (orientation: landscape) and (max-height: 32rem)'

function createMessageId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
}

function readAgeConfirmation() {
  try {
    return window.localStorage.getItem('tomingle-adult-confirmed') === 'true'
  } catch {
    return false
  }
}

function logWebRtc(event: string, details: Record<string, unknown>) {
  if (new URLSearchParams(window.location.search).get('debug') === '1') {
    console.info('[Tomingle WebRTC]', event, details)
  }
}

export function ChatPage() {
  const navigate = useNavigate()
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const messageListRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLElement>(null)
  const panelTouchStart = useRef<number | null>(null)
  const peerApiRef = useRef<ReturnType<typeof usePeerConnection> | null>(null)
  const signalingApiRef = useRef<ReturnType<typeof useSignaling> | null>(null)
  const localMediaStateRef = useRef({ camera: true, mic: true })
  const phaseRef = useRef<ConnectionState>('idle')
  const [phase, setPhase] = useState<ConnectionState>('idle')
  const [banner, setBanner] = useState<{ tone: 'error' | 'success' | 'warning'; text: string } | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [chatOpen, setChatOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [remoteHasVideoFrame, setRemoteHasVideoFrame] = useState(false)
  const [remoteVideoTimedOut, setRemoteVideoTimedOut] = useState(false)
  const [remoteVideoPaused, setRemoteVideoPaused] = useState(false)
  const [remoteCameraEnabled, setRemoteCameraEnabled] = useState(true)
  const [remoteMicrophoneEnabled, setRemoteMicrophoneEnabled] = useState(true)
  const [playbackNeedsGesture, setPlaybackNeedsGesture] = useState(false)
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(mobileLayoutQuery).matches)
  const [waitingHint, setWaitingHint] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState<ReportReason | ''>('')
  const [reportNote, setReportNote] = useState('')
  const [reportPending, setReportPending] = useState(false)
  const [ageGateOpen, setAgeGateOpen] = useState(false)
  const [ageConfirmed, setAgeConfirmed] = useState(readAgeConfirmation)
  const [ageChecked, setAgeChecked] = useState(false)
  const [reportBlockOpen, setReportBlockOpen] = useState(false)

  const media = useMedia()
  const { stream, speakerId, supportsSpeakerSelection, setSpeakerOutput } = media
  const setPhaseState = useCallback((next: ConnectionState) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  const onSignalingStatus = useCallback((status: SignalingStatus) => {
    if (status === 'reconnecting') setPhaseState('reconnecting')
    if (status === 'error') setPhaseState('error')
    if (status === 'connected' && phaseRef.current === 'reconnecting') setPhaseState('searching')
  }, [setPhaseState])

  const onServerMessage = useCallback((message: ServerMessage) => {
    if (message.type === 'matched') {
      setBanner(null)
      setMessages([])
      setWaitingHint(false)
      setRemoteHasVideoFrame(false)
      setRemoteVideoTimedOut(false)
      setRemoteVideoPaused(false)
      setRemoteCameraEnabled(true)
      setRemoteMicrophoneEnabled(true)
      if (!signalingApiRef.current?.sendMediaState(localMediaStateRef.current.camera, localMediaStateRef.current.mic)) {
        setBanner({ tone: 'warning', text: 'Camera and microphone status could not be shared yet; it will be sent when you reconnect.' })
      }
      setPhaseState('connecting')
      void peerApiRef.current?.connect(message.initiator)
    } else if (message.type === 'signal') {
      void peerApiRef.current?.handleSignal(message.signal)
    } else if (message.type === 'chat') {
      const newMessage: ChatMessage = {
        id: message.id ?? createMessageId(),
        mine: false,
        text: message.text,
        timestamp: Date.now(),
        delivery: 'sent',
      }
      setMessages((current) => [...current, newMessage])
      if (isMobile && !chatOpen) setUnread((current) => current + 1)
    } else if (message.type === 'chat-sent') {
      setMessages((current) => current.map((item) => (
        item.id === message.id ? { ...item, delivery: 'sent' } : item
      )))
    } else if (message.type === 'media-state') {
      setRemoteCameraEnabled(message.camera)
      setRemoteMicrophoneEnabled(message.mic)
    } else if (message.type === 'peer-left') {
      peerApiRef.current?.close()
      setWaitingHint(false)
      setRemoteCameraEnabled(true)
      setRemoteMicrophoneEnabled(true)
      setPhaseState('idle')
      setBanner({ tone: 'warning', text: 'The other person left. Find another person whenever you’re ready.' })
    } else if (message.type === 'report-received') {
      setReportPending(false)
      setReportOpen(false)
      setReportReason('')
      setReportNote('')
      setBanner({ tone: 'success', text: 'Your report was received. Thank you for helping keep the service safer.' })
    } else if (message.type === 'error') {
      setReportPending(false)
      setWaitingHint(false)
      if (message.requestId) {
        setMessages((current) => current.map((item) => (
          item.id === message.requestId ? { ...item, delivery: 'failed' } : item
        )))
      } else {
        setBanner({ tone: 'error', text: message.message })
      }
      if (!message.requestId && peerApiRef.current?.status !== 'connected') setPhaseState('error')
    }
  }, [chatOpen, isMobile, setPhaseState])

  const signaling = useSignaling(onServerMessage, onSignalingStatus)
  const peer = usePeerConnection(stream, signaling.sendSignal)
  useLayoutEffect(() => {
    peerApiRef.current = peer
    signalingApiRef.current = signaling
    localMediaStateRef.current = { camera: media.cameraEnabled, mic: media.microphoneEnabled }
  }, [media.cameraEnabled, media.microphoneEnabled, peer, signaling])

  const attachLocalVideo = useCallback((video: HTMLVideoElement | null) => {
    localVideoRef.current = video
    if (!video) return
    video.srcObject = stream
    if (stream) {
      void video.play().catch((error: unknown) => {
        logWebRtc('local video play rejected', {
          error: error instanceof Error ? error.message : String(error),
        })
      })
    }
  }, [stream])

  useEffect(() => {
    const list = messageListRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages])

  useEffect(() => {
    const video = remoteVideoRef.current
    if (!video) {
      logWebRtc('remote video element is not mounted', {})
      return
    }

    video.srcObject = peer.remoteStream
    setRemoteHasVideoFrame(false)
    setRemoteVideoTimedOut(false)
    setPlaybackNeedsGesture(false)
    logWebRtc('remote stream attached', {
      elementExists: true,
      tracks: peer.remoteStream?.getTracks().map((track) => ({
        kind: track.kind,
        readyState: track.readyState,
        muted: track.muted,
        enabled: track.enabled,
      })) ?? [],
      videoWidth: video.videoWidth,
      videoHeight: video.videoHeight,
      readyState: video.readyState,
      paused: video.paused,
    })

    if (!peer.remoteStream) return

    void video.play().then(() => {
      logWebRtc('remote video play succeeded', {
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        readyState: video.readyState,
        paused: video.paused,
        muted: video.muted,
      })
      setPlaybackNeedsGesture(video.muted)
    }).catch(async (error: unknown) => {
      logWebRtc('remote video autoplay rejected; retrying muted', {
        error: error instanceof Error ? error.message : String(error),
      })
      video.muted = true
      try {
        await video.play()
        logWebRtc('muted remote video play succeeded', {
          videoWidth: video.videoWidth,
          videoHeight: video.videoHeight,
          readyState: video.readyState,
          paused: video.paused,
          muted: video.muted,
        })
      } catch (mutedError: unknown) {
        logWebRtc('muted remote video play rejected', {
          error: mutedError instanceof Error ? mutedError.message : String(mutedError),
        })
      }
      setPlaybackNeedsGesture(true)
    })
  }, [peer.remoteStream])

  useEffect(() => {
    const video = remoteVideoRef.current
    if (!peer.remoteStream || !video || !speakerId || !supportsSpeakerSelection) return
    void setSpeakerOutput(video, speakerId).catch((error: unknown) => {
      setBanner({ tone: 'error', text: error instanceof Error ? error.message : 'Could not change audio output.' })
    })
  }, [peer.remoteStream, setSpeakerOutput, speakerId, supportsSpeakerSelection])

  useEffect(() => {
    const videoTracks = peer.remoteStream?.getVideoTracks() ?? []
    const updatePausedState = () => {
      setRemoteVideoPaused(videoTracks.some((track) => track.muted || track.readyState === 'ended'))
    }
    updatePausedState()
    videoTracks.forEach((track) => {
      track.addEventListener('mute', updatePausedState)
      track.addEventListener('unmute', updatePausedState)
      track.addEventListener('ended', updatePausedState)
    })
    return () => {
      videoTracks.forEach((track) => {
        track.removeEventListener('mute', updatePausedState)
        track.removeEventListener('unmute', updatePausedState)
        track.removeEventListener('ended', updatePausedState)
      })
    }
  }, [peer.remoteStream])

  useEffect(() => {
    if (phase !== 'searching') return
    const timer = window.setTimeout(() => setWaitingHint(true), 20_000)
    return () => window.clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    const query = window.matchMedia(mobileLayoutQuery)
    const update = () => setIsMobile(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const beginSearch = async () => {
    setBanner(null)
    setMessages([])
    setDraft('')
    setWaitingHint(false)
    setPhaseState('requesting')
    try {
      await media.requestMedia()
      setPhaseState('searching')
      signaling.join()
    } catch (error) {
      setPhaseState('error')
      setBanner({ tone: 'error', text: error instanceof Error ? error.message : 'Camera and microphone access failed.' })
    }
  }

  const startSearch = () => {
    if (phase !== 'idle' && phase !== 'error') return
    if (!ageConfirmed) {
      setAgeGateOpen(true)
      return
    }
    void beginSearch()
  }

  const confirmAge = () => {
    if (!ageChecked) {
      setBanner({ tone: 'warning', text: 'Please confirm that you are 18 or older before continuing.' })
      return
    }
    try {
      window.localStorage.setItem('tomingle-adult-confirmed', 'true')
    } catch {
      setBanner({ tone: 'warning', text: 'Your confirmation will only be remembered for this visit.' })
    }
    setAgeConfirmed(true)
    setAgeGateOpen(false)
    void beginSearch()
  }

  const moveToNext = () => {
    peer.close()
    setMessages([])
    setRemoteCameraEnabled(true)
    setRemoteMicrophoneEnabled(true)
    setWaitingHint(false)
    setBanner(null)
    setPhaseState('searching')
    signaling.next()
  }

  const retrySearch = () => {
    if (!media.stream) {
      void beginSearch()
      return
    }
    peer.close()
    setWaitingHint(false)
    setBanner(null)
    setPhaseState('searching')
    signaling.next()
  }

  const endChat = () => {
    signaling.leave()
    peer.close()
    media.stopMedia()
    navigate('/')
  }

  const sendChat = () => {
    const text = draft.trim()
    if (!text || peer.status !== 'connected') return
    const id = createMessageId()
    const sent = signaling.sendChat(text, id)
    setMessages((current) => [...current, {
      id,
      mine: true,
      text,
      timestamp: Date.now(),
      delivery: sent ? 'sending' : 'failed',
    }])
    if (!sent) {
      setBanner({ tone: 'error', text: 'Message not sent: the signaling service is disconnected. Your text remains in the input.' })
      return
    }
    setDraft('')
  }

  const publishMediaState = (camera: boolean, mic: boolean) => {
    if (peer.status === 'idle' || signaling.status !== 'connected') return
    if (!signaling.sendMediaState(camera, mic)) {
      setBanner({ tone: 'warning', text: 'Camera or microphone status could not be shared with the other person.' })
    }
  }

  const toggleCamera = () => {
    const camera = media.toggleCamera()
    publishMediaState(camera, media.microphoneEnabled)
  }

  const toggleMicrophone = () => {
    const mic = media.toggleMicrophone()
    publishMediaState(media.cameraEnabled, mic)
  }

  const submitReport = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!reportReason) {
      setBanner({ tone: 'warning', text: 'Choose a report reason before sending.' })
      return
    }
    if (!signaling.sendReport(reportReason, reportNote.trim())) {
      setBanner({ tone: 'error', text: 'The report could not be sent. Check the signaling connection and try again.' })
      return
    }
    setReportPending(true)
  }

  const blockAndSkip = () => {
    if (!signaling.blockAndSkip()) {
      setBanner({ tone: 'error', text: 'The block could not be sent because the signaling service is disconnected.' })
      return
    }
    peer.close()
    setMessages([])
    setRemoteCameraEnabled(true)
    setRemoteMicrophoneEnabled(true)
    setReportBlockOpen(false)
    setReportOpen(false)
    setPhaseState('searching')
    setWaitingHint(false)
    setBanner({ tone: 'success', text: 'Participant blocked for future matches. Searching for another person.' })
  }

  const saveSettings = async () => {
    try {
      await media.requestMedia(media.cameraId, media.microphoneId, peer.replaceLocalTracks)
      setSettingsOpen(false)
      setBanner({ tone: 'success', text: 'Camera and microphone settings updated.' })
    } catch (error) {
      setBanner({ tone: 'error', text: error instanceof Error ? error.message : 'Could not switch devices.' })
    }
  }

  const selectSpeaker = async (id: string) => {
    try {
      await media.setSpeakerOutput(remoteVideoRef.current, id)
    } catch (error) {
      setBanner({ tone: 'error', text: error instanceof Error ? error.message : 'Could not change audio output.' })
    }
  }

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await stageRef.current?.requestFullscreen()
      else await document.exitFullscreen()
    } catch {
      setBanner({ tone: 'error', text: 'Fullscreen is unavailable in this browser.' })
    }
  }

  const handlePanelTouchStart = (event: TouchEvent<HTMLButtonElement>) => {
    panelTouchStart.current = event.touches[0]?.clientY ?? null
  }

  const handlePanelTouchEnd = (event: TouchEvent<HTMLButtonElement>) => {
    const endY = event.changedTouches[0]?.clientY
    if (panelTouchStart.current === null || endY === undefined) return
    const delta = endY - panelTouchStart.current
    if (delta > 36) setChatOpen(false)
    else if (delta < -36) {
      setUnread(0)
      setChatOpen(true)
    }
    panelTouchStart.current = null
  }

  const toggleChat = () => {
    setUnread(0)
    setChatOpen((open) => !open)
  }

  const openChat = () => {
    setUnread(0)
    setChatOpen(true)
  }

  const handleRemoteVideoFrame = () => {
    const video = remoteVideoRef.current
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return
    setRemoteHasVideoFrame(true)
    setRemoteVideoTimedOut(false)
    logWebRtc('remote video frame available', {
      videoWidth: video.videoWidth,
      videoHeight: video.videoHeight,
      readyState: video.readyState,
      paused: video.paused,
    })
  }

  const enableRemotePlayback = () => {
    const video = remoteVideoRef.current
    if (!video) return
    video.muted = false
    void video.play().then(() => {
      setPlaybackNeedsGesture(false)
      logWebRtc('remote playback started from user gesture', {
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        readyState: video.readyState,
        paused: video.paused,
      })
    }).catch((error: unknown) => {
      setPlaybackNeedsGesture(true)
      logWebRtc('user-gesture playback rejected', {
        error: error instanceof Error ? error.message : String(error),
      })
    })
  }

  const connectionState: ConnectionState = signaling.status === 'reconnecting'
    ? 'reconnecting'
    : signaling.status === 'error' && peer.status !== 'connected'
      ? 'error'
      : peer.status === 'connected'
        ? 'connected'
        : peer.status === 'connecting'
          ? 'connecting'
          : peer.status === 'error'
            ? 'error'
          : phase

  useEffect(() => {
    if (connectionState !== 'connected' || remoteHasVideoFrame) return
    const timer = window.setTimeout(() => {
      setRemoteVideoTimedOut(true)
      logWebRtc('no decoded remote video frame after five seconds', {})
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [connectionState, peer.remoteStream, remoteHasVideoFrame])

  return (
    <main className="chat-page">
      <header className="chat-header">
        <Logo compact />
        <ConnectionStatus state={connectionState} />
        <div className="chat-header-actions">
          <Button
            variant="secondary"
            size="sm"
            aria-label="Report this participant"
            onClick={() => setReportOpen(true)}
            disabled={phase !== 'connected'}
          >
            <Flag size={18} aria-hidden="true" /> Report
          </Button>
        </div>
      </header>

      <div className="chat-layout">
        <section className="video-stage" ref={stageRef} aria-label="Video conversation">
          {banner && (
            <div className="chat-status-banner">
              <div className="status-banner" data-tone={banner.tone} role={banner.tone === 'error' ? 'alert' : 'status'} aria-live="polite">
                {banner.tone === 'error' ? <AlertCircle size={20} aria-hidden="true" /> : <CheckCircle size={20} aria-hidden="true" />}
                <span>{banner.text}</span>
                <Button variant="icon" size="sm" aria-label="Dismiss message" onClick={() => setBanner(null)}><X size={18} /></Button>
              </div>
            </div>
          )}
          <div className="remote-video">
            <video
              className="remote-feed"
              data-visible={connectionState === 'connected'}
              ref={remoteVideoRef}
              autoPlay
              playsInline
              aria-label="Remote participant video"
              onLoadedData={handleRemoteVideoFrame}
              onPlaying={handleRemoteVideoFrame}
            />
            {connectionState !== 'connected' && (
              <div className="match-state">
                {connectionState === 'searching' || connectionState === 'connecting' || connectionState === 'reconnecting' ? (
                  <>
                    <div className="radar" aria-hidden="true"><UsersIcon /></div>
                    <h2>{connectionState === 'searching' ? 'Searching for a person' : connectionState === 'reconnecting' ? 'Reconnecting' : 'Establishing your connection'}</h2>
                    <p>{connectionState === 'searching' ? 'Waiting for another person to join…' : 'Please stay on this page while we connect.'}</p>
                    {waitingHint && connectionState === 'searching' && (
                      <p className="waiting-hint">No match has joined yet. You can keep waiting or try again later.</p>
                    )}
                  </>
                ) : (
                  <>
                    <div className="empty-state-icon"><Video size={28} aria-hidden="true" /></div>
                    <h2>{connectionState === 'error' ? 'Connection unavailable' : 'Ready when you are'}</h2>
                    <p>{media.error || 'Start a search to meet another person. Your camera and microphone are only requested when you choose to join.'}</p>
                  </>
                )}
              </div>
            )}
            {connectionState === 'connected' && !remoteHasVideoFrame && (
              <div className="remote-video-placeholder" role="status" aria-live="polite">
                <div className="empty-state-icon"><UsersIcon /></div>
                <h2>{remoteVideoTimedOut ? 'Waiting for video…' : 'Connecting to their video…'}</h2>
                <p>{remoteVideoTimedOut
                  ? 'The call connected, but no video frames have arrived yet.'
                  : 'Waiting for the other person’s camera stream.'}</p>
                {remoteVideoTimedOut && (
                  <Button variant="secondary" onClick={retrySearch}>
                    <SkipForward size={18} aria-hidden="true" /> Retry connection
                  </Button>
                )}
              </div>
            )}
            {connectionState === 'connected' && remoteVideoPaused && (
              <div className="remote-media-badge" role="status">Remote video paused</div>
            )}
            {connectionState === 'connected' && !remoteCameraEnabled && (
              <div className="remote-camera-off" role="status" aria-live="polite">
                <span className="remote-camera-avatar"><UserRound size={36} aria-hidden="true" /></span>
                <strong>Camera off</strong>
                <span>Your chat partner turned off their camera.</span>
              </div>
            )}
            {connectionState === 'connected' && !remoteMicrophoneEnabled && (
              <div className="remote-mic-badge" role="status" aria-label="Your chat partner muted their microphone">
                <MicOff size={16} aria-hidden="true" /> Muted
              </div>
            )}
            {connectionState === 'connected' && remoteHasVideoFrame && playbackNeedsGesture && (
              <div className="remote-playback-overlay">
                <Button variant="secondary" onClick={enableRemotePlayback}>
                  <Video size={18} aria-hidden="true" /> Tap to play / unmute
                </Button>
              </div>
            )}
          </div>

          <div className="local-preview" aria-label="Your camera preview">
            <video
              className="local-feed"
              data-camera-enabled={Boolean(stream && media.cameraEnabled)}
              ref={attachLocalVideo}
              autoPlay
              muted
              playsInline
              aria-label="Your video preview"
            />
            {(!stream || !media.cameraEnabled) && (
              <div className="camera-placeholder"><CameraOff size={22} aria-hidden="true" /><span>{stream ? 'Camera off' : 'Camera unavailable'}</span></div>
            )}
            <span className="local-label">You</span>
          </div>

          <div className="chat-controls" aria-label="Call controls">
            <Button
              className="control-button"
              variant="icon"
              data-active={!media.microphoneEnabled}
              aria-label={media.microphoneEnabled ? 'Mute microphone' : 'Unmute microphone'}
              title={media.microphoneEnabled ? 'Mute microphone' : 'Unmute microphone'}
              onClick={toggleMicrophone}
              disabled={!media.stream}
            >
              {media.microphoneEnabled ? <Mic size={20} /> : <MicOff size={20} />}
            </Button>
            <Button
              className="control-button"
              variant="icon"
              data-active={!media.cameraEnabled}
              aria-label={media.cameraEnabled ? 'Turn camera off' : 'Turn camera on'}
              title={media.cameraEnabled ? 'Turn camera off' : 'Turn camera on'}
              onClick={toggleCamera}
              disabled={!media.stream}
            >
              {media.cameraEnabled ? <Camera size={20} /> : <CameraOff size={20} />}
            </Button>
            <Button
              className={`mobile-chat-toggle${unread ? ' has-unread' : ''}`}
              variant="icon"
              aria-label={unread ? `Open chat, ${unread} unread messages` : 'Open chat'}
              aria-expanded={chatOpen}
              title={unread ? `Open chat, ${unread} unread messages` : 'Open chat'}
              data-unread={unread > 9 ? '9+' : unread}
              onClick={openChat}
            >
              <MessageCircle size={20} aria-hidden="true" />
              {unread > 0 && <span className="unread-badge" aria-hidden="true">{unread > 9 ? '9+' : unread}</span>}
            </Button>
            <Button
              className="next-button"
              variant="primary"
              onClick={moveToNext}
              disabled={connectionState !== 'connected'}
              title="Skip this person and search again"
            >
              <SkipForward size={20} aria-hidden="true" /><span>Next</span>
            </Button>
            <Button
              className="control-button end-control"
              variant="danger"
              aria-label="End conversation"
              title="End conversation"
              onClick={endChat}
            >
              <PhoneOff size={20} />
            </Button>
            <Button
              className="control-button"
              variant="icon"
              aria-label="Device settings"
              title="Device settings"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings size={20} />
            </Button>
            <Button
              className="control-button fullscreen-control"
              variant="icon"
              aria-label="Toggle fullscreen"
              title="Toggle fullscreen"
              onClick={() => { void toggleFullscreen() }}
            >
              <Maximize size={20} />
            </Button>
          </div>
        </section>

        <aside
          className="chat-panel"
          data-open={chatOpen}
          aria-label="Text chat"
          aria-hidden={isMobile && !chatOpen}
          inert={isMobile && !chatOpen}
        >
          <Button
            className="sheet-handle"
            variant="ghost"
            aria-label={chatOpen ? 'Close chat panel' : 'Open chat panel'}
            onTouchStart={handlePanelTouchStart}
            onTouchEnd={handlePanelTouchEnd}
            onClick={toggleChat}
          >
            <span className="visually-hidden">Swipe or tap to toggle chat</span>
          </Button>
          <div className="chat-panel-header">
            <div>
              <strong>Text chat</strong>
              <small>{connectionState === 'connected' ? 'Messages in this conversation' : 'Available when connected'}</small>
            </div>
            <Button className="mobile-chat-close" variant="icon" aria-label="Close chat" onClick={() => setChatOpen(false)}>
              <X size={20} />
            </Button>
          </div>
          <div ref={messageListRef} className="chat-message-list" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Conversation messages">
            {messages.length === 0 ? (
              <div className="chat-empty"><MessageCircle size={24} aria-hidden="true" /><p>Messages will appear here after you connect.</p></div>
            ) : messages.map((message) => (
              <div className={`message${message.mine ? ' mine' : ''}`} key={message.id}>
                <span>{message.text}</span>
                <time dateTime={new Date(message.timestamp).toISOString()}>
                  {new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(message.timestamp)}
                </time>
                {message.mine && message.delivery && (
                  <small className="message-delivery" data-status={message.delivery} role={message.delivery === 'failed' ? 'status' : undefined}>
                    {message.delivery === 'failed' ? 'Message not sent' : message.delivery === 'sending' ? 'Sending…' : 'Sent'}
                  </small>
                )}
              </div>
            ))}
          </div>
          <form className="message-compose" onSubmit={(event) => { event.preventDefault(); sendChat() }}>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={connectionState === 'connected' ? 'Write a message…' : 'Chat unavailable'}
              aria-label="Write a chat message"
              maxLength={1000}
              disabled={connectionState !== 'connected'}
            />
            <Button type="submit" variant="primary" size="md" aria-label="Send message" disabled={connectionState !== 'connected' || !draft.trim()}>
              <Send size={20} />
            </Button>
          </form>
        </aside>
      </div>

      {phase === 'idle' && (
        <div className="search-start">
          <Button size="lg" loading={media.busy} onClick={startSearch}>
            <UsersIcon /> Find a stranger
          </Button>
        </div>
      )}
      {phase === 'error' && (
        <div className="search-start">
          <Button size="lg" onClick={retrySearch}>
            <SkipForward size={20} aria-hidden="true" /> Retry connection
          </Button>
        </div>
      )}

      {ageGateOpen && (
        <Modal title="Before you connect" onClose={() => setAgeGateOpen(false)}>
          <div className="age-notice">
            <p>Tomingle is for adults 18 and older. You may meet strangers; do not share your address, financial details, or other sensitive information.</p>
            <p>You can skip, block, report, or leave at any time. Read the <Link to="/terms">Terms of use</Link>.</p>
          </div>
          <label className="age-confirm">
            <input type="checkbox" checked={ageChecked} onChange={(event) => setAgeChecked(event.target.checked)} />
            <span>I confirm that I am 18 or older and agree to the Terms of use.</span>
          </label>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setAgeGateOpen(false)}>Cancel</Button>
            <Button onClick={confirmAge}>Continue</Button>
          </div>
        </Modal>
      )}

      {settingsOpen && (
        <Modal title="Device settings" onClose={() => setSettingsOpen(false)}>
          <div className="settings-grid">
            <label>
              Camera
              <select value={media.cameraId} onChange={(event) => media.setCameraId(event.target.value)}>
                {media.devices.filter((device) => device.kind === 'videoinput').map((device, index) => (
                  <option value={device.deviceId} key={device.deviceId}>{device.label || `Camera ${index + 1}`}</option>
                ))}
              </select>
            </label>
            <label>
              Microphone
              <select value={media.microphoneId} onChange={(event) => media.setMicrophoneId(event.target.value)}>
                {media.devices.filter((device) => device.kind === 'audioinput').map((device, index) => (
                  <option value={device.deviceId} key={device.deviceId}>{device.label || `Microphone ${index + 1}`}</option>
                ))}
              </select>
            </label>
            {media.supportsSpeakerSelection ? (
              <label>
                Speaker output
                <select value={media.speakerId} onChange={(event) => { void selectSpeaker(event.target.value) }} disabled={!peer.remoteStream}>
                  {media.devices.filter((device) => device.kind === 'audiooutput').map((device, index) => (
                    <option value={device.deviceId} key={device.deviceId}>{device.label || `Speaker ${index + 1}`}</option>
                  ))}
                </select>
                <span className="form-help">Choose where remote call audio plays.</span>
              </label>
            ) : (
              <p className="form-help">This browser does not support speaker selection; audio uses the system default.</p>
            )}
          </div>
          <div className="settings-actions">
            <Button variant="secondary" onClick={() => setSettingsOpen(false)}>Cancel</Button>
            <Button loading={media.busy} onClick={() => { void saveSettings() }}>Save settings</Button>
          </div>
        </Modal>
      )}

      {reportOpen && (
        <Modal title="Report participant" onClose={() => { if (!reportPending) setReportOpen(false) }}>
          <form className="report-form" onSubmit={submitReport}>
            <p className="modal-copy">Reports include your selected reason and optional note, but never include video or chat transcripts.</p>
            <label>
              Reason
              <select
                value={reportReason}
                onChange={(event) => setReportReason(reportReasons.find((reason) => reason.value === event.target.value)?.value ?? '')}
                required
              >
                <option value="">Select a reason</option>
                {reportReasons.map((reason) => <option value={reason.value} key={reason.value}>{reason.label}</option>)}
              </select>
            </label>
            <label>
              Optional note
              <textarea value={reportNote} onChange={(event) => setReportNote(event.target.value)} maxLength={300} rows={4} />
              <span className="form-help">{reportNote.length}/300 characters</span>
            </label>
            <div className="settings-actions">
              <Button variant="secondary" type="button" onClick={() => setReportBlockOpen((open) => !open)}>
                {reportBlockOpen ? 'Hide block action' : 'Block and skip'}
              </Button>
              <Button variant="danger" type="submit" loading={reportPending}>Send report</Button>
            </div>
            {reportBlockOpen && (
              <div className="status-banner" data-tone="warning">
                <span>Block this participant from future matches and move on?</span>
                <Button variant="danger" size="sm" type="button" onClick={blockAndSkip}>Block &amp; skip</Button>
              </div>
            )}
          </form>
        </Modal>
      )}
    </main>
  )
}

function UsersIcon() {
  return <Users size={20} aria-hidden="true" />
}
