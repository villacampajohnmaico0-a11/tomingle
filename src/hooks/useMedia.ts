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
  const [cameraEnabled, setCameraEnabled] = useState(true)
  const [microphoneEnabled, setMicrophoneEnabled] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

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
    let nextStream: MediaStream | null = null
    try {
      nextStream = await navigator.mediaDevices.getUserMedia({
        video: selectedCamera ? { deviceId: { exact: selectedCamera } } : true,
        audio: selectedMicrophone ? { deviceId: { exact: selectedMicrophone } } : true,
      })
      nextStream.getVideoTracks().forEach((track) => { track.enabled = cameraEnabled })
      nextStream.getAudioTracks().forEach((track) => { track.enabled = microphoneEnabled })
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
      setError(message)
      throw new Error(message, { cause })
    } finally {
      setBusy(false)
    }
  }, [cameraEnabled, cameraId, microphoneEnabled, microphoneId])

  const stopMedia = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setStream(null)
  }, [])

  const toggleCamera = useCallback(() => {
    const enabled = !cameraEnabled
    streamRef.current?.getVideoTracks().forEach((track) => { track.enabled = enabled })
    setCameraEnabled(enabled)
    return enabled
  }, [cameraEnabled])

  const toggleMicrophone = useCallback(() => {
    const enabled = !microphoneEnabled
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = enabled })
    setMicrophoneEnabled(enabled)
    return enabled
  }, [microphoneEnabled])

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
    cameraEnabled,
    microphoneEnabled,
    busy,
    error,
    supportsSpeakerSelection,
    setCameraId,
    setMicrophoneId,
    setSpeakerId,
    requestMedia,
    stopMedia,
    toggleCamera,
    toggleMicrophone,
    setSpeakerOutput,
  }
}
