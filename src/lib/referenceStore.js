// Loads a word's reference landmark trajectory from /public/references/<slug>.json
// — a plain JSON array of 30 rows x 146 floats, in the exact same normalized
// format processSequence() produces for a live attempt. Produced by the
// Reference Recorder tool (src/pages/ReferenceRecorderPage.jsx), which
// reuses this app's own live camera + preprocessing pipeline, so a
// reference file is guaranteed to be in the same format by construction —
// there's no separate export tool whose format could drift out of sync.
//
// Used by two independent consumers, both of which must degrade gracefully
// when a word has no reference file yet (mirroring the DEMO MODE pattern
// used for the model itself):
//   - SkeletonPlayback (offline fallback for the Learn view's reference clip)
//   - coachingSignals.js (DTW comparison against the learner's attempt)

const cache = new Map() // slug -> Promise<Float32Array[] | null>

function toSequence(data) {
  if (!Array.isArray(data)) return null
  const seq = data.map((row) => (row instanceof Float32Array ? row : Float32Array.from(row)))
  return seq.length ? seq : null
}

/** slug: the word's slug (see wordLookup.slugify). Returns a Promise<Float32Array[] | null> — null if missing/invalid, never rejects. */
export function loadReferenceSequence(slug) {
  if (!cache.has(slug)) {
    cache.set(
      slug,
      fetch(`/references/${slug}.json`)
        .then((res) => (res.ok ? res.json() : null))
        .then(toSequence)
        .catch(() => null)
    )
  }
  return cache.get(slug)
}
