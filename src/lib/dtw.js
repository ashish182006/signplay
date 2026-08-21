// Dynamic Time Warping — aligns a learner's attempt against a word's
// reference trajectory so per-timestep comparisons are comparing the "same
// moment" of the sign, even if the learner signed faster/slower or with
// different pacing than the reference. Standard O(n*m) DP; with n=m=30
// (both sequences already resampled to DEFAULT_TIMESTEPS) that's a trivial
// 30x30 table, no performance concerns.

function segmentDistance(a, b, start, end) {
  let sum = 0
  for (let i = start; i < end; i++) {
    const d = a[i] - b[i]
    sum += d * d
  }
  return Math.sqrt(sum)
}

/**
 * seqA, seqB: arrays of same-width Float32Array/number[] rows.
 * range: optional [start, end) to restrict the distance metric to a column
 * slice of each row (e.g. just the hand columns, ignoring pose/flags).
 * Returns { path: [[i,j], ...] in order from the start of both sequences to
 * the end, cost: total alignment cost, normalizedCost: cost / path.length }.
 */
export function dtwAlign(seqA, seqB, { range } = {}) {
  const n = seqA.length
  const m = seqB.length
  const width = seqA[0]?.length ?? 0
  const [start, end] = range ?? [0, width]

  if (!n || !m) return { path: [], cost: 0, normalizedCost: 0 }

  // D[i][j] = min cost to align seqA[0..i) with seqB[0..j)
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity))
  D[0][0] = 0
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const localCost = segmentDistance(seqA[i - 1], seqB[j - 1], start, end)
      D[i][j] = localCost + Math.min(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1])
    }
  }

  const path = []
  let i = n
  let j = m
  while (i > 0 && j > 0) {
    path.push([i - 1, j - 1])
    const diag = D[i - 1][j - 1]
    const up = D[i - 1][j]
    const left = D[i][j - 1]
    const min = Math.min(diag, up, left)
    if (min === diag) {
      i--
      j--
    } else if (min === up) {
      i--
    } else {
      j--
    }
  }
  while (i > 0) {
    path.push([--i, 0])
  }
  while (j > 0) {
    path.push([0, --j])
  }
  path.reverse()

  const cost = D[n][m]
  return { path, cost, normalizedCost: cost / path.length }
}
