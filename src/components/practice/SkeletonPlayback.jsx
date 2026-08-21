import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { unpackFrame } from '../../lib/preprocess'
import { HAND_CONNECTIONS, POSE_CONNECTIONS, COLOR_LEFT, COLOR_RIGHT, COLOR_POSE, drawSkeleton } from '../../lib/skeletonDraw'

// Reference sequences are torso-normalized (roughly centered at the origin,
// in shoulder-width units) rather than raw [0,1] image-space — this scale
// maps that normalized range into a canvas-filling display.
const DISPLAY_SCALE = 0.12
const FRAME_MS = 90 // ~11fps, a readable pace for a looping reference

function toFrac(p) {
  return { x: 0.5 + p.x * DISPLAY_SCALE, y: 0.5 + p.y * DISPLAY_SCALE }
}

/** Loops a stored (normalized) reference sequence as a skeleton-only animation — the offline fallback when a word has no local video clip. */
export function SkeletonPlayback({ sequence }) {
  const { t } = useTranslation()
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!sequence?.length) return undefined
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let frameIndex = 0
    let lastTime = 0
    let raf

    function draw(now) {
      if (now - lastTime >= FRAME_MS) {
        lastTime = now
        const w = canvas.width
        const h = canvas.height
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = '#fbf6ec'
        ctx.fillRect(0, 0, w, h)

        const { left, right, pose, hasLeft, hasRight } = unpackFrame(sequence[frameIndex])
        drawSkeleton(ctx, pose.map(toFrac), POSE_CONNECTIONS, COLOR_POSE, w, h)
        if (hasLeft) drawSkeleton(ctx, left.map(toFrac), HAND_CONNECTIONS, COLOR_LEFT, w, h)
        if (hasRight) drawSkeleton(ctx, right.map(toFrac), HAND_CONNECTIONS, COLOR_RIGHT, w, h)

        frameIndex = (frameIndex + 1) % sequence.length
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [sequence])

  return (
    <>
      <canvas ref={canvasRef} width={480} height={360} aria-label={t('practice.skeletonAria')} />
      <span className="skeleton-fallback-tag">{t('practice.skeletonFallbackTag')}</span>
    </>
  )
}
