// Landmark preprocessing — a deliberate port of extract_holistic.py's
// process_frame() in the sibling extractor/ project (read that file's own
// docstring for the canonical, most detailed spec). If you change the
// layout/normalization here, change it there too (and vice versa) — a
// mismatch silently breaks every prediction.
//
// ---------------------------------------------------------------------------
// FEATURE LAYOUT — 146 floats per frame, 30 frames per sequence:
//
//   [  0 :  63)  LEFT_HAND   21 landmarks x (x,y,z), MediaPipe hand order (0=WRIST..20=PINKY_TIP)
//   [ 63 : 126)  RIGHT_HAND  same 21 x (x,y,z) layout
//   [126 : 144)  POSE        6 arm points x (x,y,z): LEFT_SHOULDER, RIGHT_SHOULDER,
//                            LEFT_ELBOW, RIGHT_ELBOW, LEFT_WRIST, RIGHT_WRIST
//                            (BlazePose indices 11,12,13,14,15,16)
//   [144]        LEFT_HAND_PRESENT   flag: 1.0 if the left hand was detected, else 0.0
//   [145]        RIGHT_HAND_PRESENT  flag: 1.0 if the right hand was detected, else 0.0
//
// Normalization (every x,y,z above, hands and pose alike), computed fresh
// per frame from THAT frame's own pose — no cross-frame carry-over:
//   mid_shoulder   = midpoint(LEFT_SHOULDER, RIGHT_SHOULDER)
//   shoulder_width = 2D (x,y) distance between them
//   normalized     = (point - mid_shoulder) / shoulder_width
//
// A frame where pose (shoulders) isn't detected at all cannot be normalized:
// it becomes an all-zero 146-vector, with both presence flags forced to 0
// REGARDLESS of whether a hand was actually visible in frame — matching
// extract_holistic.py's process_frame() exactly. That all-zero vector then
// counts as "hand absent" for trimIdle() below, same as the training script's
// trim_no_hand_edges(). This is a real (if occasionally lossy) characteristic
// of the training data, not a live-inference simplification — the model was
// trained against exactly this behavior, so live inference has to match it
// rather than "improve" on it unilaterally.
// ---------------------------------------------------------------------------

export const HAND_LANDMARK_COUNT = 21
export const HAND_DIM = HAND_LANDMARK_COUNT * 3 // 63
export const POSE_SUBSET = [
  [11, 'LEFT_SHOULDER'],
  [12, 'RIGHT_SHOULDER'],
  [13, 'LEFT_ELBOW'],
  [14, 'RIGHT_ELBOW'],
  [15, 'LEFT_WRIST'],
  [16, 'RIGHT_WRIST'],
]
export const POSE_DIM = POSE_SUBSET.length * 3 // 18
export const FLAGS_DIM = 2
export const FRAME_DIM = 2 * HAND_DIM + POSE_DIM + FLAGS_DIM // 146
export const DEFAULT_TIMESTEPS = 30

export const LEFT_HAND_OFFSET = 0
export const RIGHT_HAND_OFFSET = HAND_DIM // 63
export const POSE_OFFSET = 2 * HAND_DIM // 126
export const LEFT_PRESENCE_INDEX = 2 * HAND_DIM + POSE_DIM // 144
export const RIGHT_PRESENCE_INDEX = LEFT_PRESENCE_INDEX + 1 // 145

const POSE_LEFT_SHOULDER = 11
const POSE_RIGHT_SHOULDER = 12
const MIN_SHOULDER_WIDTH = 1e-6 // matches extract_holistic.py's floor, avoids div-by-zero

function landmarkXYZ(lm) {
  return [lm.x, lm.y, lm.z]
}

function normalizePoint([x, y, z], origin, scale) {
  return [(x - origin[0]) / scale, (y - origin[1]) / scale, (z - origin[2]) / scale]
}

function writePoint(vector, offset, point) {
  vector[offset] = point[0]
  vector[offset + 1] = point[1]
  vector[offset + 2] = point[2]
}

/**
 * Unwraps the JS Tasks API's per-detection outer array down to the flat
 * landmark lists this pipeline works with. NOTE: unlike the Python Tasks API
 * (which returns pose_landmarks/left_hand_landmarks/right_hand_landmarks as
 * flat landmark lists directly), the JS/Web Tasks API types these as
 * NormalizedLandmark[][] — an array of detections, index [0] being "the"
 * holistic subject — verified against the MediaPipe source
 * (holistic_landmarker_result.ts). Empty array (not a missing key) when
 * nothing was detected, same as Python.
 */
export function extractRawLandmarks(result) {
  return {
    leftHandLandmarks: result.leftHandLandmarks?.[0] ?? [],
    rightHandLandmarks: result.rightHandLandmarks?.[0] ?? [],
    poseLandmarks: result.poseLandmarks?.[0] ?? [],
  }
}

/**
 * Mirrors extract_holistic.py's process_frame(): the normalized 146-dim
 * vector for one frame, built entirely from that frame's own detections.
 * raw: { leftHandLandmarks, rightHandLandmarks, poseLandmarks } — flat
 * landmark arrays, e.g. from extractRawLandmarks().
 */
export function processFrame(raw) {
  const poseLandmarks = raw.poseLandmarks
  if (!poseLandmarks || !poseLandmarks.length) {
    return { vector: new Float32Array(FRAME_DIM), hasLeft: false, hasRight: false, hasPose: false }
  }

  const leftShoulder = landmarkXYZ(poseLandmarks[POSE_LEFT_SHOULDER])
  const rightShoulder = landmarkXYZ(poseLandmarks[POSE_RIGHT_SHOULDER])
  const origin = [
    (leftShoulder[0] + rightShoulder[0]) / 2,
    (leftShoulder[1] + rightShoulder[1]) / 2,
    (leftShoulder[2] + rightShoulder[2]) / 2,
  ]
  const dx = leftShoulder[0] - rightShoulder[0]
  const dy = leftShoulder[1] - rightShoulder[1]
  const scale = Math.max(Math.hypot(dx, dy), MIN_SHOULDER_WIDTH)

  const leftLandmarks = raw.leftHandLandmarks ?? []
  const rightLandmarks = raw.rightHandLandmarks ?? []
  const hasLeft = leftLandmarks.length > 0
  const hasRight = rightLandmarks.length > 0

  const vector = new Float32Array(FRAME_DIM)
  if (hasLeft) {
    for (let i = 0; i < HAND_LANDMARK_COUNT; i++) {
      writePoint(vector, LEFT_HAND_OFFSET + i * 3, normalizePoint(landmarkXYZ(leftLandmarks[i]), origin, scale))
    }
  }
  if (hasRight) {
    for (let i = 0; i < HAND_LANDMARK_COUNT; i++) {
      writePoint(vector, RIGHT_HAND_OFFSET + i * 3, normalizePoint(landmarkXYZ(rightLandmarks[i]), origin, scale))
    }
  }
  for (let i = 0; i < POSE_SUBSET.length; i++) {
    const [poseIdx] = POSE_SUBSET[i]
    writePoint(vector, POSE_OFFSET + i * 3, normalizePoint(landmarkXYZ(poseLandmarks[poseIdx]), origin, scale))
  }
  vector[LEFT_PRESENCE_INDEX] = hasLeft ? 1.0 : 0.0
  vector[RIGHT_PRESENCE_INDEX] = hasRight ? 1.0 : 0.0

  return { vector, hasLeft, hasRight, hasPose: true }
}

/** Drop leading/trailing frames where neither hand was detected (including frames zeroed out by a missing pose — see file header). */
export function trimIdle(processedFrames) {
  let start = 0
  let end = processedFrames.length - 1
  const present = (f) => f.hasLeft || f.hasRight
  while (start < processedFrames.length && !present(processedFrames[start])) start++
  while (end >= 0 && !present(processedFrames[end])) end--
  if (start > end) return []
  return processedFrames.slice(start, end + 1)
}

/** frames: Float32Array[FRAME_DIM][] (length n) -> exactly `timesteps` frames via linear interpolation. */
export function resample(frames, timesteps = DEFAULT_TIMESTEPS) {
  const n = frames.length
  if (n === timesteps) return frames.map((f) => Float32Array.from(f))
  if (n === 1) return Array.from({ length: timesteps }, () => Float32Array.from(frames[0]))

  const out = []
  for (let j = 0; j < timesteps; j++) {
    const pos = (j * (n - 1)) / (timesteps - 1)
    const i0 = Math.floor(pos)
    const i1 = Math.min(i0 + 1, n - 1)
    const t = pos - i0
    const a = frames[i0]
    const b = frames[i1]
    const row = new Float32Array(a.length)
    for (let k = 0; k < a.length; k++) row[k] = a[k] + (b[k] - a[k]) * t
    out.push(row)
  }
  return out
}

/**
 * Trim + normalize (but don't resample) one recording's raw per-frame
 * landmark captures. processSequence() below is just this + resample().
 * Throws when there's nothing usable, same as the Python extractor logging
 * "FAILED (no hands detected in any frame)" and skipping the clip.
 * rawFrames: array of { leftHandLandmarks, rightHandLandmarks, poseLandmarks }, e.g. from extractRawLandmarks().
 */
export function normalizeTrimmedSequence(rawFrames) {
  const processed = rawFrames.map(processFrame)
  const trimmed = trimIdle(processed)
  if (!trimmed.length) {
    // English fallback message in case this is ever logged/read outside the
    // UI; the UI itself renders t(err.i18nKey) instead (this is a plain lib
    // module, not a component, so it can't call useTranslation() itself —
    // see coachingSignals.js's header comment for the same reasoning).
    const err = new Error(
      'No hand was detected anywhere in that recording (or your upper body/shoulders were out of frame for those moments) — try again with your hand(s) and shoulders clearly in frame.'
    )
    err.i18nKey = 'coaching.errors.noHandDetected'
    throw err
  }
  return trimmed.map((f) => f.vector)
}

/**
 * Full pipeline: raw per-frame landmark captures for one recorded attempt ->
 * a (timesteps, FRAME_DIM) sequence ready for the model.
 */
export function processSequence(rawFrames, timesteps = DEFAULT_TIMESTEPS) {
  return resample(normalizeTrimmedSequence(rawFrames), timesteps)
}

/** (timesteps, FRAME_DIM) array-of-Float32Array -> a flat Float32Array, row-major, for tf.tensor3d([...], [1, timesteps, FRAME_DIM]). */
export function flattenSequence(sequence) {
  const flat = new Float32Array(sequence.length * FRAME_DIM)
  sequence.forEach((row, i) => flat.set(row, i * FRAME_DIM))
  return flat
}

/**
 * Inverse of the packing processFrame() does: a flat FRAME_DIM vector ->
 * { left: [21 {x,y,z}], right: [21 {x,y,z}], pose: [6 {x,y,z}], hasLeft, hasRight }.
 * Used wherever a normalized vector needs to be drawn or read landmark-by-
 * landmark again — the offline skeleton fallback player and the reference-
 * comparison coaching signals both need this.
 */
export function unpackFrame(vector) {
  const readPoints = (offset, count) => {
    const pts = []
    for (let i = 0; i < count; i++) {
      const base = offset + i * 3
      pts.push({ x: vector[base], y: vector[base + 1], z: vector[base + 2] })
    }
    return pts
  }
  return {
    left: readPoints(LEFT_HAND_OFFSET, HAND_LANDMARK_COUNT),
    right: readPoints(RIGHT_HAND_OFFSET, HAND_LANDMARK_COUNT),
    pose: readPoints(POSE_OFFSET, POSE_SUBSET.length),
    hasLeft: vector[LEFT_PRESENCE_INDEX] > 0.5,
    hasRight: vector[RIGHT_PRESENCE_INDEX] > 0.5,
  }
}

// At least half the resampled frames must have a hand present. trimIdle()
// already drops leading/trailing no-hand frames, but interior dropout
// (tracking lost mid-recording) can still leave a mostly-empty capture.
const MIN_HAND_PRESENCE_FRACTION = 0.5

// Average frame-to-frame wrist displacement (normalized, shoulder-width
// units) below which a capture counts as "no real movement" — a still pose
// held for the whole recording, or a hand that's technically detected but
// never actually signs. Deliberately set below coachingSignals.js's
// SPEED_IDEAL_MIN (0.03, the *low end of a legitimately slow sign*), so
// this only rejects captures that are essentially motionless, not just
// slow ones — same reasoning as this file's other heuristic constants
// (see e.g. coachingSignals.js's SHAPE_COST_SCALE comment): not
// independently tuned against real footage yet, adjust if it ever proves
// too strict/lenient in practice.
const MIN_AVG_HAND_VELOCITY = 0.01

/**
 * Coarse sanity check on the final (timesteps, FRAME_DIM) sequence, run
 * right before it would be sent to the backend — catches an obviously
 * empty (no hand in frame) or motionless (hand present but never moves)
 * capture locally, so it never costs a network round trip for a prediction
 * the backend was never going to answer meaningfully. Deliberately coarse
 * (frame-count fraction + wrist displacement, nothing sign-specific) — a
 * gate, not a classifier.
 */
export function hasPlausibleSign(sequence) {
  const total = sequence.length
  if (!total) return false

  let presentCount = 0
  let velocitySum = 0
  let velocityCount = 0
  let prevWrist = null

  for (const frame of sequence) {
    const hasLeft = frame[LEFT_PRESENCE_INDEX] >= 0.5
    const hasRight = frame[RIGHT_PRESENCE_INDEX] >= 0.5
    if (hasLeft || hasRight) presentCount++

    const points = []
    if (hasLeft) points.push([frame[LEFT_HAND_OFFSET], frame[LEFT_HAND_OFFSET + 1], frame[LEFT_HAND_OFFSET + 2]])
    if (hasRight) points.push([frame[RIGHT_HAND_OFFSET], frame[RIGHT_HAND_OFFSET + 1], frame[RIGHT_HAND_OFFSET + 2]])

    if (points.length) {
      const wrist = [0, 0, 0]
      for (const p of points) {
        wrist[0] += p[0] / points.length
        wrist[1] += p[1] / points.length
        wrist[2] += p[2] / points.length
      }
      if (prevWrist) {
        velocitySum += Math.hypot(wrist[0] - prevWrist[0], wrist[1] - prevWrist[1], wrist[2] - prevWrist[2])
        velocityCount++
      }
      prevWrist = wrist
    } else {
      prevWrist = null // don't count a jump across a hand-absent gap as movement
    }
  }

  if (presentCount / total < MIN_HAND_PRESENCE_FRACTION) return false
  if (!velocityCount || velocitySum / velocityCount < MIN_AVG_HAND_VELOCITY) return false
  return true
}
