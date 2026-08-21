// Exponential moving average smoothing for the on-screen skeleton overlay
// only — purely cosmetic, so the drawn skeleton doesn't jitter frame to
// frame. The raw (unsmoothed) landmarks are what get buffered for
// preprocess.js; smoothing those would change what the model sees relative
// to how the training extractor built its data, so the two paths are kept
// deliberately separate. See useAttemptRecorder.js for where they split.

const ALPHA = 0.5 // higher = less smoothing, more responsive

/** Smooths an array of {x,y,z} landmarks against the previous smoothed array of the same length. Returns a new array. */
export function emaSmoothLandmarks(prevSmoothed, current) {
  if (!current || !current.length) return null
  if (!prevSmoothed || prevSmoothed.length !== current.length) {
    return current.map((p) => ({ x: p.x, y: p.y, z: p.z }))
  }
  return current.map((p, i) => ({
    x: ALPHA * p.x + (1 - ALPHA) * prevSmoothed[i].x,
    y: ALPHA * p.y + (1 - ALPHA) * prevSmoothed[i].y,
    z: ALPHA * p.z + (1 - ALPHA) * prevSmoothed[i].z,
  }))
}
