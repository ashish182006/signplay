import { useCallback, useEffect, useRef, useState } from 'react'
import { createHolisticDetector } from '../lib/holisticDetector'
import { emaSmoothLandmarks } from '../lib/ema'
import { extractRawLandmarks } from '../lib/preprocess'

// Detection now runs on a mirrored copy of the frame (see holisticDetector.js's
// MIRRORING comment), so result landmarks come back in mirrored-x space. The
// overlay canvas draws on top of the still-unmirrored <video> element (CSS
// mirrors the whole .video-frame container for display), so points used for
// drawing need their x flipped back to line up with what's actually on
// screen. This is display-only — extractRawLandmarks(result) below, which
// feeds preprocess.js and the backend, is untouched and correctly keeps the
// mirrored-space (now training-matching) coordinates.
function mirrorXForDisplay(landmarks) {
  if (!landmarks) return null
  return landmarks.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }))
}

/**
 * Runs HolisticLandmarker over `videoRef`'s stream continuously while
 * `active`. Two separate outputs, deliberately kept apart:
 *
 *  - `overlayRef.current` — EMA-smoothed landmarks for drawing only. Mutated
 *    in place every frame WITHOUT going through React state, so the ~60fps
 *    detection loop doesn't force a React re-render every frame; the canvas
 *    component reads this ref from its own rAF loop.
 *  - `startRecording()/stopRecording()` — buffers the RAW (unsmoothed)
 *    per-frame landmarks for a practice attempt, exactly as
 *    preprocess.processFrame() will consume them. Smoothing is cosmetic
 *    only and must never reach the data the model sees.
 */
export function useHolisticStream(videoRef, { active }) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(null)

  const detectorRef = useRef(null)
  const rafRef = useRef(null)
  const overlayRef = useRef({ left: null, right: null, pose: null })
  const recordingRef = useRef(null) // null while not recording, else an array being appended to

  useEffect(() => {
    let cancelled = false
    createHolisticDetector()
      .then((detector) => {
        if (cancelled) {
          detector.close()
          return
        }
        detectorRef.current = detector
        setReady(true)
      })
      .catch((err) => {
        if (!cancelled) setError(err)
      })
    return () => {
      cancelled = true
      detectorRef.current?.close()
      detectorRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!ready || !active) return undefined

    function loop() {
      const video = videoRef.current
      const detector = detectorRef.current
      if (video && detector && video.readyState >= 2) {
        const result = detector.detect(video)

        if (recordingRef.current) {
          recordingRef.current.push(extractRawLandmarks(result))
        }

        const left = mirrorXForDisplay(result.leftHandLandmarks?.[0] ?? null)
        const right = mirrorXForDisplay(result.rightHandLandmarks?.[0] ?? null)
        const pose = mirrorXForDisplay(result.poseLandmarks?.[0] ?? null)
        overlayRef.current = {
          left: emaSmoothLandmarks(overlayRef.current.left, left),
          right: emaSmoothLandmarks(overlayRef.current.right, right),
          pose: emaSmoothLandmarks(overlayRef.current.pose, pose),
        }
      }
      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [ready, active, videoRef])

  const startRecording = useCallback(() => {
    recordingRef.current = []
  }, [])

  /** Stops buffering and returns the raw frames collected since startRecording(). */
  const stopRecording = useCallback(() => {
    const frames = recordingRef.current ?? []
    recordingRef.current = null
    return frames
  }, [])

  return { ready, error, overlayRef, startRecording, stopRecording }
}
