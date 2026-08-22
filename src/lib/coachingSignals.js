// Specific, per-signal coaching feedback — this is SEPARATE from the
// backend's recognition (see lib/api.js). The backend says WHICH sign it
// thinks you made; this file says HOW to improve it, by comparing the learner's
// landmark trajectory against a stored reference trajectory for the word
// being practiced (see referenceStore.js / the Reference Recorder tool).
// Both are shown together in the UI, never conflated.
//
// This file is deliberately translation-agnostic: it returns i18next KEYS
// (and interpolation params), never literal English text — translation is a
// presentation concern, done by the component that renders these results
// (CoachingMeters.jsx), via useTranslation()'s t(). That keeps this module
// pure/testable (its output doesn't depend on which language happens to be
// active) and keeps every user-facing string in one place: the locale JSON.
//
// Two modes:
//   'reference' — a reference trajectory exists for this word. Every signal
//      is a genuine comparison (DTW-aligned) against it, with a concrete
//      directional instruction.
//   'heuristic' — no reference recorded for this word yet. Falls back to
//      scoring the motion's own characteristics (no comparison possible),
//      with correspondingly less specific tips. Mirrors the app's existing
//      DEMO MODE pattern: gracefully degrade, and say so, rather than fail.
//
// A note on the "4 signals": the task this was built against asked for 4
// *meters* (position/speed/orientation/accuracy — unchanged, accuracy is
// the model's own confidence, not a coaching comparison) AND 4 *detailed*
// signals (position/orientation/speed/movement-shape). Reconciled here as:
// the 3 existing non-accuracy meters (position/speed/orientation) each get
// a DTW-derived tip; movement SHAPE is a 4th, additional text-only insight
// (not a 5th progress meter) that also feeds the "focus on this next"
// prioritization alongside the other three.
//
// A note on left/right directions: holisticDetector.js mirrors the video
// frame before MediaPipe ever sees it (see that file's MIRRORING comment —
// needed to match the handedness convention the training data was captured
// under), so landmark x-coordinates already live in the same left/right
// space the learner sees on screen: no inversion needed here. "Learner's x
// greater than reference's" simply reads as *further right* on screen, and
// the fix is phrased as "move left" — direct, not backwards. (This file
// used to carry the opposite convention, back when detection ran on the
// raw/unmirrored frame and only the on-screen preview was CSS-mirrored;
// that inversion no longer applies now that mirroring happens before
// detection instead of only at display time — get this backwards again and
// the app tells learners to move the wrong way, so it's called out at each
// use below, not just here.)

import { HAND_DIM, RIGHT_HAND_OFFSET, unpackFrame } from './preprocess'
import { dtwAlign } from './dtw'

const WRIST_IDX = 0
const MIDDLE_MCP_IDX = 9

function clamp01(v) {
  return Math.min(1, Math.max(0, v ?? 0))
}
function sub(a, b) {
  return [a.x - b.x, a.y - b.y, a.z - b.z]
}
function normVec(v) {
  return Math.hypot(v[0], v[1], v[2])
}
function normalizeVec(v) {
  const n = normVec(v) || 1
  return [v[0] / n, v[1] / n, v[2] / n]
}
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/** One frame's active-hand centroid + wrist->middle-MCP direction, averaged across whichever hand(s) are present. null if neither hand present. */
function frameHandSummary(vector) {
  const { left, right, hasLeft, hasRight } = unpackFrame(vector)
  const points = []
  const dirs = []
  if (hasLeft) {
    points.push(left[WRIST_IDX])
    dirs.push(normalizeVec(sub(left[MIDDLE_MCP_IDX], left[WRIST_IDX])))
  }
  if (hasRight) {
    points.push(right[WRIST_IDX])
    dirs.push(normalizeVec(sub(right[MIDDLE_MCP_IDX], right[WRIST_IDX])))
  }
  if (!points.length) return null
  const centroid = points.reduce(
    (a, p) => ({ x: a.x + p.x / points.length, y: a.y + p.y / points.length, z: a.z + p.z / points.length }),
    { x: 0, y: 0, z: 0 }
  )
  const avgDir = dirs.reduce((a, d) => [a[0] + d[0] / dirs.length, a[1] + d[1] / dirs.length, a[2] + d[2] / dirs.length], [0, 0, 0])
  return { centroid, dir: normalizeVec(avgDir) }
}

// ---------------------------------------------------------------------------
// Reference-comparison mode
// ---------------------------------------------------------------------------

const POSITION_OK_THRESHOLD = 0.35 // shoulder-widths of average offset; below this, "spot on"

function positionSignal(learnerSeq, referenceSeq, path) {
  const diffs = []
  for (const [i, j] of path) {
    const l = frameHandSummary(learnerSeq[i])
    const r = frameHandSummary(referenceSeq[j])
    if (!l || !r) continue
    diffs.push({ dx: l.centroid.x - r.centroid.x, dy: l.centroid.y - r.centroid.y })
  }
  if (!diffs.length) {
    return { score: 0, tipKey: 'coaching.position.noData' }
  }
  const avgDx = diffs.reduce((s, d) => s + d.dx, 0) / diffs.length
  const avgDy = diffs.reduce((s, d) => s + d.dy, 0) / diffs.length
  const magnitude = Math.hypot(avgDx, avgDy)
  const score = clamp01(1 - magnitude / (POSITION_OK_THRESHOLD * 3))

  if (magnitude <= POSITION_OK_THRESHOLD) return { score, tipKey: 'coaching.position.spotOn' }
  if (Math.abs(avgDy) >= Math.abs(avgDx)) {
    return { score, tipKey: avgDy > 0 ? 'coaching.position.tooLow' : 'coaching.position.tooHigh' }
  }
  // See file header re: x already lives in on-screen (mirrored) space.
  return { score, tipKey: avgDx > 0 ? 'coaching.position.moveLeft' : 'coaching.position.moveRight' }
}

const ORIENTATION_OK_MISALIGNMENT = 0.2 // 1 - cosine similarity; below this, "good"

function orientationSignal(learnerSeq, referenceSeq, path) {
  const diffs = []
  for (const [i, j] of path) {
    const l = frameHandSummary(learnerSeq[i])
    const r = frameHandSummary(referenceSeq[j])
    if (!l || !r) continue
    diffs.push({ dx: l.dir[0] - r.dir[0], dy: l.dir[1] - r.dir[1], dz: l.dir[2] - r.dir[2], similarity: dot(l.dir, r.dir) })
  }
  if (!diffs.length) {
    return { score: 0, tipKey: 'coaching.orientation.noData' }
  }
  const avgSimilarity = diffs.reduce((s, d) => s + d.similarity, 0) / diffs.length
  const score = clamp01((avgSimilarity + 1) / 2)
  const misalignment = 1 - avgSimilarity
  if (misalignment <= ORIENTATION_OK_MISALIGNMENT) return { score, tipKey: 'coaching.orientation.good' }

  const avgDx = diffs.reduce((s, d) => s + d.dx, 0) / diffs.length
  const avgDy = diffs.reduce((s, d) => s + d.dy, 0) / diffs.length
  const avgDz = diffs.reduce((s, d) => s + d.dz, 0) / diffs.length
  const dominant = Math.max(Math.abs(avgDx), Math.abs(avgDy), Math.abs(avgDz))

  // NOTE on z: MediaPipe's z is a roughly-depth axis (more negative ~ closer
  // to camera in most captures), so a negative learner-vs-reference z
  // difference is treated here as "facing more toward the camera / outward"
  // — this sign convention is a best effort, not independently verified
  // against real footage (no camera available in this environment). If
  // "outward"/"inward" ever reads backwards against real recordings, flip
  // the comparison below rather than distrust the rest of the pipeline.
  if (dominant === Math.abs(avgDz)) {
    return { score, tipKey: avgDz < 0 ? 'coaching.orientation.rotateOutward' : 'coaching.orientation.rotateInward' }
  }
  if (dominant === Math.abs(avgDy)) {
    return { score, tipKey: avgDy < 0 ? 'coaching.orientation.tiltDown' : 'coaching.orientation.tiltUp' }
  }
  // See file header re: x already lives in on-screen (mirrored) space.
  return { score, tipKey: avgDx > 0 ? 'coaching.orientation.rotateLeft' : 'coaching.orientation.rotateRight' }
}

const SPEED_PHASES = [
  [0, 10],
  [10, 20],
  [20, 30],
]
const SPEED_PHASE_NAMES = ['start', 'middle', 'end']
const SPEED_RATIO_OK_BAND = [0.75, 1.35] // learner/reference phase-speed ratio considered "good pace"

function phaseHandVelocity(seq, [start, end]) {
  const points = []
  for (let i = start; i < end && i < seq.length; i++) {
    const s = frameHandSummary(seq[i])
    if (s) points.push(s.centroid)
  }
  if (points.length < 2) return 0
  let total = 0
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y, points[i].z - points[i - 1].z)
  }
  return total / (points.length - 1)
}

function phaseRatio(learnerV, refV) {
  if (refV < 1e-4 && learnerV < 1e-4) return 1
  if (refV < 1e-4) return 3
  return Math.min(4, Math.max(0.05, learnerV / refV))
}

function speedSignal(learnerSeq, referenceSeq) {
  const phases = SPEED_PHASES.map(([s, e], idx) => {
    const ratio = phaseRatio(phaseHandVelocity(learnerSeq, [s, e]), phaseHandVelocity(referenceSeq, [s, e]))
    return { name: SPEED_PHASE_NAMES[idx], ratio }
  })
  const worst = phases.reduce((a, b) => (Math.abs(Math.log(b.ratio)) > Math.abs(Math.log(a.ratio)) ? b : a))
  const overallRatio = phases.reduce((s, p) => s + p.ratio, 0) / phases.length
  const score = clamp01(1 - Math.abs(Math.log(overallRatio)) / Math.log(3))

  if (worst.ratio >= SPEED_RATIO_OK_BAND[0] && worst.ratio <= SPEED_RATIO_OK_BAND[1]) {
    return { score, tipKey: 'coaching.speed.good' }
  }
  // `phaseKey` (not a translated word) — the component composes the final
  // sentence via t('coaching.speed.tooFast', { phase: t('coaching.phase.'+phaseKey) }).
  if (worst.ratio > SPEED_RATIO_OK_BAND[1]) {
    return { score, tipKey: 'coaching.speed.tooFast', tipParams: { phaseKey: worst.name } }
  }
  return { score, tipKey: 'coaching.speed.tooSlow', tipParams: { phaseKey: worst.name } }
}

const SHAPE_COST_SCALE = 2.0 // normalized DTW cost (avg distance per aligned frame pair); tune once real reference recordings exist

function trajectoryExtent(seq) {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const frame of seq) {
    const s = frameHandSummary(frame)
    if (!s) continue
    minX = Math.min(minX, s.centroid.x)
    maxX = Math.max(maxX, s.centroid.x)
    minY = Math.min(minY, s.centroid.y)
    maxY = Math.max(maxY, s.centroid.y)
  }
  return Number.isFinite(minX) ? Math.hypot(maxX - minX, maxY - minY) : 0
}

function shapeSignal(learnerSeq, referenceSeq, dtwResult) {
  const score = clamp01(1 - dtwResult.normalizedCost / SHAPE_COST_SCALE)
  if (dtwResult.normalizedCost < SHAPE_COST_SCALE * 0.35) {
    return { score, tipKey: 'coaching.shape.matches' }
  }
  const amplitudeRatio = trajectoryExtent(referenceSeq) > 1e-4 ? trajectoryExtent(learnerSeq) / trajectoryExtent(referenceSeq) : 1
  if (amplitudeRatio < 0.75) {
    return { score, tipKey: 'coaching.shape.smaller' }
  }
  if (amplitudeRatio > 1.3) {
    return { score, tipKey: 'coaching.shape.larger' }
  }
  return { score, tipKey: 'coaching.shape.different' }
}

function computeReferenceSignals(learnerSequence, referenceSequence, accuracy) {
  // Align on the hand columns only [0, RIGHT_HAND_OFFSET + HAND_DIM) — pose
  // and the presence flags shouldn't drive the timing alignment.
  const dtwResult = dtwAlign(learnerSequence, referenceSequence, { range: [0, RIGHT_HAND_OFFSET + HAND_DIM] })
  const position = positionSignal(learnerSequence, referenceSequence, dtwResult.path)
  const orientation = orientationSignal(learnerSequence, referenceSequence, dtwResult.path)
  const speed = speedSignal(learnerSequence, referenceSequence)
  const shape = shapeSignal(learnerSequence, referenceSequence, dtwResult)

  return buildResult('reference', { position, speed, orientation, shape }, accuracy)
}

// ---------------------------------------------------------------------------
// Heuristic fallback mode (no reference recorded for this word yet) — scores
// the motion's own characteristics, same approach as this file's earlier
// revision. Necessarily less specific: there's nothing to compare against.
// ---------------------------------------------------------------------------

const POSITION_IDEAL_MIN = 0.5
const POSITION_IDEAL_MAX = 3.5
const SPEED_IDEAL_MIN = 0.03
const SPEED_IDEAL_MAX = 0.35

function bandScore(value, min, max) {
  if (value >= min && value <= max) return 1
  const width = max - min || 1
  const dist = value < min ? min - value : value - max
  return Math.max(0, 1 - dist / width)
}

function heuristicPosition(perFrame) {
  const present = perFrame.filter(Boolean)
  if (!present.length) return { score: 0, tipKey: 'coaching.heuristic.position.noHand' }
  const avgRadius = present.reduce((s, f) => s + normVec([f.centroid.x, f.centroid.y, f.centroid.z]), 0) / present.length
  const score = bandScore(avgRadius, POSITION_IDEAL_MIN, POSITION_IDEAL_MAX)
  if (score > 0.7) return { score, tipKey: 'coaching.heuristic.position.reasonable' }
  return { score, tipKey: avgRadius > POSITION_IDEAL_MAX ? 'coaching.heuristic.position.tooFar' : 'coaching.heuristic.position.tooClose' }
}

function heuristicSpeed(perFrame) {
  const velocities = []
  for (let i = 1; i < perFrame.length; i++) {
    const prev = perFrame[i - 1]
    const cur = perFrame[i]
    if (!prev || !cur) continue
    velocities.push(Math.hypot(cur.centroid.x - prev.centroid.x, cur.centroid.y - prev.centroid.y, cur.centroid.z - prev.centroid.z))
  }
  if (!velocities.length) return { score: 0, tipKey: 'coaching.heuristic.speed.noMotion' }
  const avgSpeed = velocities.reduce((a, v) => a + v, 0) / velocities.length
  const score = bandScore(avgSpeed, SPEED_IDEAL_MIN, SPEED_IDEAL_MAX)
  if (score > 0.7) return { score, tipKey: 'coaching.speed.good' }
  return { score, tipKey: avgSpeed > SPEED_IDEAL_MAX ? 'coaching.heuristic.speed.tooFast' : 'coaching.heuristic.speed.tooSlow' }
}

function heuristicOrientation(perFrame) {
  const similarities = []
  for (let i = 1; i < perFrame.length; i++) {
    const prev = perFrame[i - 1]
    const cur = perFrame[i]
    if (!prev || !cur) continue
    similarities.push(dot(prev.dir, cur.dir))
  }
  if (!similarities.length) return { score: 0, tipKey: 'coaching.heuristic.orientation.noMotion' }
  const avg = similarities.reduce((a, v) => a + v, 0) / similarities.length
  const score = clamp01((avg + 1) / 2)
  return { score, tipKey: score > 0.7 ? 'coaching.heuristic.orientation.good' : 'coaching.heuristic.orientation.unsteady' }
}

function computeHeuristicSignals(learnerSequence, accuracy) {
  const perFrame = learnerSequence.map(frameHandSummary)
  const position = heuristicPosition(perFrame)
  const speed = heuristicSpeed(perFrame)
  const orientation = heuristicOrientation(perFrame)
  const shape = { score: (position.score + speed.score + orientation.score) / 3, tipKey: 'coaching.shape.noReference' }

  return buildResult('heuristic', { position, speed, orientation, shape }, accuracy)
}

// ---------------------------------------------------------------------------

function buildResult(mode, { position, speed, orientation, shape }, accuracy) {
  const candidates = [
    { key: 'position', ...position },
    { key: 'speed', ...speed },
    { key: 'orientation', ...orientation },
    { key: 'shape', ...shape },
  ]
  const focus = candidates.reduce((worst, c) => (c.score < worst.score ? c : worst))

  return {
    mode,
    signals: { position: position.score, speed: speed.score, orientation: orientation.score, accuracy: clamp01(accuracy) },
    tips: {
      position: { tipKey: position.tipKey, tipParams: position.tipParams },
      speed: { tipKey: speed.tipKey, tipParams: speed.tipParams },
      orientation: { tipKey: orientation.tipKey, tipParams: orientation.tipParams },
      shape: { tipKey: shape.tipKey, tipParams: shape.tipParams },
    },
    focus: { key: focus.key, tipKey: focus.tipKey, tipParams: focus.tipParams, score: focus.score },
  }
}

/**
 * learnerSequence: the learner's (30, 146) resampled+normalized sequence
 * (preprocess.processSequence()'s output). referenceSequence: the matching
 * word's (30, 146) reference sequence from referenceStore.js, or null/
 * undefined if none has been recorded yet. accuracy: the classifier's
 * confidence (0..1) for its predicted word.
 *
 * Returns { mode: 'reference'|'heuristic', signals: {position,speed,
 * orientation,accuracy}, tips: {position,speed,orientation,shape} — each
 * {tipKey, tipParams?} for the caller to translate — , focus: {key,tipKey,
 * tipParams?,score} }.
 */
export function computeCoachingSignals(learnerSequence, referenceSequence, accuracy) {
  if (referenceSequence && referenceSequence.length) {
    return computeReferenceSignals(learnerSequence, referenceSequence, accuracy)
  }
  return computeHeuristicSignals(learnerSequence, accuracy)
}
