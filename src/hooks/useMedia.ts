import { useCallback, useEffect, useRef, useState } from 'react'

export type TrackReplacement = (stream: MediaStream) => Promise<void>

function supportsSinkSelection(element: HTMLMediaElement): element is HTMLMediaElement & {
  setSinkId: (sinkId: string) => Promise<void>
} {
  return 'setSinkId' in element && typeof element.setSinkId === 'function'
}

export function useMedia() {
  const streamRef = useRef<MediaStream | null>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [cameraId, setCameraId] = useState('')
  const [microphoneId, setMicrophoneId] = useState('')
  const [speakerId, setSpeakerId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [unavailableReason, setUnavailableReason] = useState<'permission' | 'device' | null>(null)

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  const requestMedia = useCallback(async (
    selectedCamera = cameraId,
    selectedMicrophone = microphoneId,
    replaceTracks?: TrackReplacement,
  ): Promise<MediaStream> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      const message = 'Camera and microphone access requires a secure browser connection.'
      setError(message)
      throw new Error(message)
    }

    setBusy(true)
    setError('')
    setUnavailableReason(null)
    let nextStream: MediaStream | null = null
    try {
      nextStream = await navigator.mediaDevices.getUserMedia({
        video: selectedCamera ? { deviceId: { exact: selectedCamera } } : true,
        audio: selectedMicrophone ? { deviceId: { exact: selectedMicrophone } } : true,
      })
      const available = await navigator.mediaDevices.enumerateDevices()

      const currentStream = streamRef.current
      if (currentStream && replaceTracks) await replaceTracks(nextStream)

      streamRef.current = nextStream
      setStream(nextStream)
      currentStream?.getTracks().forEach((track) => track.stop())

      setDevices(available)
      setCameraId(selectedCamera || available.find((device) => device.kind === 'videoinput')?.deviceId || '')
      setMicrophoneId(selectedMicrophone || available.find((device) => device.kind === 'audioinput')?.deviceId || '')
      return nextStream
    } catch (cause) {
      nextStream?.getTracks().forEach((track) => track.stop())
      const message = cause instanceof DOMException && cause.name === 'NotAllowedError'
        ? 'Camera or microphone permission was denied. Allow access in your browser settings and try again.'
        : cause instanceof Error
          ? cause.message
          : 'Unable to access the selected camera or microphone.'
      if (cause instanceof DOMException && cause.name === 'NotAllowedError') {
        setUnavailableReason('permission')
      } else if (cause instanceof DOMException && cause.name === 'NotFoundError') {
        if (typeof navigator.mediaDevices.enumerateDevices === 'function') {
          try {
            const available = await navigator.mediaDevices.enumerateDevices()
            if (!available.some((device) => device.kind === 'videoinput')) setUnavailableReason('device')
          } catch (enumerationError: unknown) {
            console.error('Could not check for an available camera after media access failed.', enumerationError)
          }
        }
      }
      setError(message)
      throw new Error(message, { cause })
    } finally {
      setBusy(false)
    }
  }, [cameraId, microphoneId])

  const stopMedia = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setStream(null)
  }, [])

  const setSpeakerOutput = useCallback(async (element: HTMLMediaElement | null, id: string) => {
    if (!element || !supportsSinkSelection(element)) {
      throw new Error('Speaker selection is not supported in this browser; audio will use the system default.')
    }
    await element.setSinkId(id)
    setSpeakerId(id)
  }, [])

  const supportsSpeakerSelection = typeof HTMLMediaElement !== 'undefined'
    && 'setSinkId' in HTMLMediaElement.prototype

  return {
    stream,
    devices,
    cameraId,
    microphoneId,
    speakerId,
    busy,
    error,
    unavailableReason,
    supportsSpeakerSelection,
    setCameraId,
    setMicrophoneId,
    setSpeakerId,
    requestMedia,
    stopMedia,
    setSpeakerOutput,
  }
}
