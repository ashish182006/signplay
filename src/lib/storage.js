// All gamification/dashboard state lives here, in the browser's own
// localStorage — there is no backend. One record per completed practice
// attempt; everything else (streak, per-sign bests, badges) is derived from
// this array on read, so there's only ever one source of truth to get out
// of sync.

const STORAGE_KEY = 'signplay:attempts:v1'

function newId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `a_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

function reviveAttempt(raw) {
  return { ...raw, timestamp: new Date(raw.timestamp) }
}

function serializeAttempt(attempt) {
  return { ...attempt, timestamp: attempt.timestamp.toISOString() }
}

export function loadAttempts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(reviveAttempt).filter((a) => !Number.isNaN(a.timestamp.getTime())) : []
  } catch (err) {
    console.warn('[SignPlay] could not read attempts from localStorage', err)
    return []
  }
}

function persist(attempts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(attempts.map(serializeAttempt)))
  } catch (err) {
    console.warn('[SignPlay] could not save attempts to localStorage (storage full/unavailable?)', err)
  }
}

/**
 * Record one completed practice attempt.
 * word: the WORDS word being practiced. predictedLabel/confidence: the
 * model's output. signals: { position, speed, orientation, accuracy } 0..1.
 * Returns the updated full attempts array.
 */
export function saveAttempt({ word, predictedLabel, confidence, isCorrect, signals }) {
  const attempts = loadAttempts()
  attempts.push({
    id: newId(),
    word,
    timestamp: new Date(),
    predictedLabel,
    score: signals.accuracy,
    isCorrect,
    signals,
  })
  persist(attempts)
  return attempts
}

export function clearAttempts() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (err) {
    console.warn('[SignPlay] could not clear attempts from localStorage', err)
  }
}
