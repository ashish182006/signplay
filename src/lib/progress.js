// Derives every dashboard/overview number from the raw attempts array —
// mirrors the shape the earlier (backend-backed) version of this dashboard
// used, but computed locally since there's no API response to normalize
// anymore.

function localDayKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function computeStreak(attempts) {
  if (!attempts.length) return 0
  const days = new Set(attempts.map((a) => localDayKey(a.timestamp)))
  let streak = 0
  const cursor = new Date()
  while (days.has(localDayKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

/** Average the 4 skill signals across a set of attempts (e.g. all, or one word). */
export function averageSignals(attempts) {
  if (!attempts.length) return { position: 0, speed: 0, orientation: 0, accuracy: 0 }
  const sum = attempts.reduce(
    (acc, a) => ({
      position: acc.position + a.signals.position,
      speed: acc.speed + a.signals.speed,
      orientation: acc.orientation + a.signals.orientation,
      accuracy: acc.accuracy + a.signals.accuracy,
    }),
    { position: 0, speed: 0, orientation: 0, accuracy: 0 }
  )
  const n = attempts.length
  return {
    position: sum.position / n,
    speed: sum.speed / n,
    orientation: sum.orientation / n,
    accuracy: sum.accuracy / n,
  }
}

/** Group attempts by local calendar day -> count, for the attempts-per-day chart. */
export function attemptsPerDay(attempts) {
  const byDay = new Map()
  for (const a of attempts) {
    const key = localDayKey(a.timestamp)
    byDay.set(key, (byDay.get(key) ?? 0) + 1)
  }
  return [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, count]) => ({ date, count }))
}

/** Canonical progress shape the dashboard/practice UI renders from. */
export function deriveProgress(attempts) {
  const sorted = [...attempts].sort((a, b) => a.timestamp - b.timestamp)

  const bestPerWord = {}
  const sumPerWord = {}
  const countPerWord = {}
  for (const a of sorted) {
    bestPerWord[a.word] = Math.max(bestPerWord[a.word] ?? 0, a.score)
    sumPerWord[a.word] = (sumPerWord[a.word] ?? 0) + a.score
    countPerWord[a.word] = (countPerWord[a.word] ?? 0) + 1
  }
  const avgPerWord = {}
  for (const word of Object.keys(sumPerWord)) avgPerWord[word] = sumPerWord[word] / countPerWord[word]

  const avgScore = sorted.length ? sorted.reduce((s, a) => s + a.score, 0) / sorted.length : 0
  const bestScore = Object.values(bestPerWord).length ? Math.max(...Object.values(bestPerWord)) : 0

  return {
    attempts: sorted,
    totalAttempts: sorted.length,
    bestPerWord,
    avgPerWord,
    avgScore,
    bestScore,
    signsLearned: Object.keys(bestPerWord).length,
    streak: computeStreak(sorted),
  }
}
