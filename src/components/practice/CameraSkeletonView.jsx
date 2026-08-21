import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCamera } from '../../hooks/useCamera'
import { useHolisticStream } from '../../hooks/useHolisticStream'
import { POSE_SUBSET } from '../../lib/preprocess'
import { Loading, ErrorBlock } from '../shared/StateBlocks'
import { HAND_CONNECTIONS, POSE_CONNECTIONS, COLOR_LEFT, COLOR_RIGHT, COLOR_POSE, drawSkeleton } from '../../lib/skeletonDraw'

const RECORD_DURATION_MS = 3000

/**
 * Live camera + skeleton overlay + the "record a 3-second attempt" control.
 * Recording produces raw HolisticLandmarker frames and hands them to
 * onRecordingComplete — this component only owns the camera/canvas, not
 * preprocessing or prediction.
 */
export function CameraSkeletonView({ onRecordingComplete, disabled }) {
  const { t } = useTranslation()
  const { videoRef, status: cameraStatus, error: cameraError } = useCamera()
  const { ready, error: detectorError, overlayRef, startRecording, stopRecording } = useHolisticStream(videoRef, {
    active: cameraStatus === 'ready',
  })
  const canvasRef = useRef(null)
  const drawRafRef = useRef(null)
  const [recording, setRecording] = useState(false)
  const [progress, setProgress] = useState(0)
  const recordTimeoutRef = useRef(null)
  const progressRafRef = useRef(null)

  // Independent draw loop — reads overlayRef each frame without going
  // through React state, so this repaints at display refresh rate without
  // re-rendering the rest of the component tree.
  useEffect(() => {
    if (cameraStatus !== 'ready' || !ready) return undefined
    function draw() {
      const canvas = canvasRef.current
      const video = videoRef.current
      if (canvas && video && video.videoWidth) {
        if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth
        if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        const { left, right, pose } = overlayRef.current
        if (pose) {
          const subset = POSE_SUBSET.map(([idx]) => pose[idx]).filter(Boolean)
          if (subset.length === POSE_SUBSET.length) {
            drawSkeleton(ctx, subset, POSE_CONNECTIONS, COLOR_POSE, canvas.width, canvas.height)
          }
        }
        if (left) drawSkeleton(ctx, left, HAND_CONNECTIONS, COLOR_LEFT, canvas.width, canvas.height)
        if (right) drawSkeleton(ctx, right, HAND_CONNECTIONS, COLOR_RIGHT, canvas.width, canvas.height)
      }
      drawRafRef.current = requestAnimationFrame(draw)
    }
    drawRafRef.current = requestAnimationFrame(draw)
    return () => {
      if (drawRafRef.current) cancelAnimationFrame(drawRafRef.current)
    }
  }, [cameraStatus, ready, overlayRef, videoRef])

  useEffect(() => {
    return () => {
      if (recordTimeoutRef.current) clearTimeout(recordTimeoutRef.current)
      if (progressRafRef.current) cancelAnimationFrame(progressRafRef.current)
    }
  }, [])

  function handleRecord() {
    if (recording || !ready) return
    setRecording(true)
    setProgress(0)
    startRecording()

    const startedAt = performance.now()
    function tick() {
      const pct = Math.min(100, ((performance.now() - startedAt) / RECORD_DURATION_MS) * 100)
      setProgress(pct)
      if (pct < 100) progressRafRef.current = requestAnimationFrame(tick)
    }
    progressRafRef.current = requestAnimationFrame(tick)

    recordTimeoutRef.current = setTimeout(() => {
      const frames = stopRecording()
      setRecording(false)
      setProgress(0)
      onRecordingComplete(frames)
    }, RECORD_DURATION_MS)
  }

  return (
    <div>
      <div className="video-frame mirrored">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video ref={videoRef} muted playsInline aria-label={t('practice.cameraFeedAria')} />
        <canvas ref={canvasRef} aria-hidden="true" />
        {cameraStatus === 'starting' && (
          <div className="video-placeholder">
            <Loading label={t('practice.startingCamera')} />
          </div>
        )}
        {cameraStatus === 'error' && (
          <div className="video-placeholder">
            <ErrorBlock error={cameraError} />
          </div>
        )}
      </div>

      <div className="record-controls">
        <button className="btn-primary" onClick={handleRecord} disabled={disabled || recording || cameraStatus !== 'ready' || !ready}>
          {recording
            ? t('practice.recording')
            : detectorError
              ? t('practice.trackingUnavailable')
              : ready
                ? t('practice.startSign')
                : t('practice.loadingTracker')}
        </button>
        {recording && (
          <div className="record-progress" aria-label={t('practice.recordingProgressAria')}>
            <div className="record-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>
      {detectorError && (
        <p style={{ color: 'var(--status-critical)', fontSize: '0.82rem', marginTop: 8 }}>
          {detectorError.message}
        </p>
      )}
    </div>
  )
}
