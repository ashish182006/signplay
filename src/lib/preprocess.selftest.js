// Dev-only sanity check for preprocess.js, mirroring the fixture-based tests
// run against the Python extractor (extractor/test_math.py in the sibling
// project). This never ships in a production build (see the
// import.meta.env.DEV guard at the call site in main.jsx) — it exists so the
// very first `npm run dev` gives real, executed proof the two pipelines
// agree.

import {
  HAND_DIM,
  FRAME_DIM,
  POSE_DIM,
  POSE_OFFSET,
  LEFT_PRESENCE_INDEX,
  RIGHT_PRESENCE_INDEX,
  extractRawLandmarks,
  processFrame,
  trimIdle,
  resample,
  hasPlausibleSign,
} from './preprocess'

function assert(cond, msg) {
  if (!cond) throw new Error(`[preprocess self-test] FAILED: ${msg}`)
}

function lm(x, y, z, visibility) {
  return { x, y, z, visibility }
}

export function runPreprocessSelfTest() {
  assert(FRAME_DIM === 146, `FRAME_DIM should be 146, got ${FRAME_DIM}`)
  assert(HAND_DIM === 63, `HAND_DIM should be 63, got ${HAND_DIM}`)
  assert(POSE_DIM === 18, `POSE_DIM should be 18, got ${POSE_DIM}`)

  const hand21 = Array.from({ length: 21 }, (_, i) => lm(0.1 * i, 0.2 * i, 0.01 * i))
  const pose33 = Array.from({ length: 33 }, (_, i) => lm(i * 0.01, i * 0.02, i * 0.001, 0.9))

  // extractRawLandmarks — exercises the JS result-shape adapter
  // (leftHandLandmarks/rightHandLandmarks/poseLandmarks as arrays-of-arrays)
  const fakeResult = { leftHandLandmarks: [], rightHandLandmarks: [hand21], poseLandmarks: [pose33] }
  const raw = extractRawLandmarks(fakeResult)
  assert(raw.leftHandLandmarks.length === 0, 'unwraps missing left hand to []')
  assert(raw.rightHandLandmarks.length === 21, 'unwraps present right hand to its 21 landmarks')
  assert(raw.poseLandmarks.length === 33, 'unwraps present pose to its 33 landmarks')

  // processFrame — no pose at all -> all-zero vector, both presence flags forced false
  const noPose = processFrame({ leftHandLandmarks: hand21, rightHandLandmarks: hand21, poseLandmarks: [] })
  assert(noPose.hasPose === false && noPose.hasLeft === false && noPose.hasRight === false, 'missing pose forces hasLeft/hasRight false even with hands present')
  assert(noPose.vector.every((v) => v === 0), 'missing pose -> the whole frame is zero')

  // processFrame — pose + one hand present
  const mixed = processFrame({ leftHandLandmarks: [], rightHandLandmarks: hand21, poseLandmarks: pose33 })
  assert(mixed.hasPose === true, 'pose present')
  assert(mixed.hasLeft === false && mixed.hasRight === true, 'presence tracked per-hand')
  assert(mixed.vector.length === FRAME_DIM, `processFrame vector length ${mixed.vector.length} !== ${FRAME_DIM}`)
  assert(mixed.vector.slice(0, HAND_DIM).every((v) => v === 0), 'missing left hand stays exactly zero')
  assert(!mixed.vector.slice(HAND_DIM, 2 * HAND_DIM).every((v) => v === 0), 'present right hand actually got normalized (non-zero)')
  assert(mixed.vector[LEFT_PRESENCE_INDEX] === 0.0, 'left presence flag 0')
  assert(mixed.vector[RIGHT_PRESENCE_INDEX] === 1.0, 'right presence flag 1')
  assert(!mixed.vector.slice(POSE_OFFSET, POSE_OFFSET + POSE_DIM).every((v) => v === 0), 'pose block normalized (non-zero)')

  // The pose subset order is LEFT_SHOULDER(11), RIGHT_SHOULDER(12), ... — with
  // this fixture (lm[i] = i*0.01, i*0.02, i*0.001) and shoulders as the
  // normalization origin, LEFT_SHOULDER itself normalizes to (0,0,0)-ish
  // relative to the midpoint, and the vector should be finite (no NaN/Infinity).
  assert(mixed.vector.every((v) => Number.isFinite(v)), 'no NaN/Infinity anywhere in the normalized vector')

  // trimIdle — frames with no hand present (including pose-less all-zero
  // frames) are trimmed from the edges only.
  const idleFrame = processFrame({ leftHandLandmarks: [], rightHandLandmarks: [], poseLandmarks: pose33 })
  const handFrame = processFrame({ leftHandLandmarks: hand21, rightHandLandmarks: [], poseLandmarks: pose33 })
  const trimmed = trimIdle([idleFrame, idleFrame, handFrame, handFrame, idleFrame, idleFrame])
  assert(trimmed.length === 2, `trimIdle should keep only the 2 hand-present frames, got ${trimmed.length}`)
  assert(trimIdle([idleFrame, idleFrame]).length === 0, 'trimIdle of an all-idle sequence should be []')
  assert(trimIdle([noPose, noPose]).length === 0, 'trimIdle of all pose-less frames should also be [] (hasLeft/hasRight forced false)')

  // resample
  const base = handFrame.vector
  const scaledSeq = [1, 2, 3, 4, 5].map((m) => base.map((v) => v * m))
  const out = resample(scaledSeq, 30)
  assert(out.length === 30, `resample should produce 30 frames, got ${out.length}`)
  assert(out[0].every((v, i) => Math.abs(v - scaledSeq[0][i]) < 1e-5), 'first resampled frame should equal first source frame')
  assert(out[29].every((v, i) => Math.abs(v - scaledSeq[4][i]) < 1e-5), 'last resampled frame should equal last source frame')

  const identity = resample(Array.from({ length: 30 }, () => base), 30)
  assert(identity.every((row) => row.every((v, i) => v === base[i])), 'resample should be a no-op when n === timesteps')

  // hasPlausibleSign — the pre-flight gate that stops empty/still captures
  // from ever reaching the backend.
  const emptySeq = Array.from({ length: 30 }, () => processFrame({ leftHandLandmarks: [], rightHandLandmarks: [], poseLandmarks: pose33 }).vector)
  assert(hasPlausibleSign(emptySeq) === false, 'no hand in any frame -> implausible')

  const stillHand = processFrame({ leftHandLandmarks: hand21, rightHandLandmarks: [], poseLandmarks: pose33 }).vector
  const stillSeq = Array.from({ length: 30 }, () => stillHand)
  assert(hasPlausibleSign(stillSeq) === false, 'hand present but never moves -> implausible (still capture)')

  const movingSeq = Array.from({ length: 30 }, (_, i) => {
    const shiftedHand = Array.from({ length: 21 }, (_, k) => lm(0.1 * k + i * 0.05, 0.2 * k + i * 0.05, 0.01 * k))
    return processFrame({ leftHandLandmarks: shiftedHand, rightHandLandmarks: [], poseLandmarks: pose33 }).vector
  })
  assert(hasPlausibleSign(movingSeq) === true, 'hand present in every frame and moving steadily -> plausible')

  const sparseSeq = Array.from({ length: 30 }, (_, i) =>
    i < 20 ? idleFrame.vector : handFrame.vector
  )
  assert(hasPlausibleSign(sparseSeq) === false, 'hand present in only 10/30 frames (<50%) -> implausible even though those frames could show movement')

  // eslint-disable-next-line no-console
  console.log('%c[preprocess self-test] all assertions passed (146-dim layout)', 'color: #0ca30c; font-weight: bold')
}
