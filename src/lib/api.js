// Talks to the real recognition backend — replaces the abandoned in-browser
// TF.js model entirely. The backend is now the single source of truth for
// predictions; this app's job is only to capture + normalize landmarks (see
// preprocess.js's 146-feature layout) and ship them over the wire.

const API_URL = import.meta.env.VITE_API_URL

export const UNKNOWN_CONFIDENCE_THRESHOLD = 0.5

// The free tier of ngrok shows an interstitial "you are about to visit..."
// HTML page to any client that hasn't sent this header, which would break
// both the health check and /recognize (the browser would get HTML back
// instead of JSON). Harmless to send against a non-ngrok backend too.
const NGROK_HEADER = { 'ngrok-skip-browser-warning': 'true' }

/** Thrown when the backend can't be reached at all (tunnel down, DNS failure, CORS block, non-2xx response) — distinct from a low-confidence "unknown sign" result, which means the backend *did* answer. */
export class BackendUnreachableError extends Error {
  constructor(cause) {
    super("Could not reach the recognition backend — check your connection and that the backend/tunnel is running.")
    this.name = 'BackendUnreachableError'
    this.i18nKey = 'errors.cantReachModel'
    this.cause = cause
  }
}

function requireApiUrl() {
  if (!API_URL) {
    throw new Error(
      'VITE_API_URL is not set. Add it to app/.env for local dev, or to your Vercel project\'s ' +
        'Environment Variables for deploys, e.g. VITE_API_URL=https://xxxx.ngrok-free.app'
    )
  }
  return API_URL
}

/**
 * sequence: a (timesteps, FRAME_DIM) array of Float32Array from
 * preprocess.processSequence()/resample() — the exact 146-feature layout
 * the training extractor produces. POSTs it to {VITE_API_URL}/recognize as
 * {"sequence": [[...]]} and returns { label, confidence, isUnknown }.
 */
export async function recognizeSequence(sequence) {
  const base = requireApiUrl()
  const body = JSON.stringify({ sequence: sequence.map((frame) => Array.from(frame)) })

  let res
  try {
    res = await fetch(`${base}/recognize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...NGROK_HEADER },
      body,
    })
  } catch (err) {
    throw new BackendUnreachableError(err)
  }

  if (!res.ok) {
    throw new BackendUnreachableError(new Error(`Backend responded ${res.status} ${res.statusText}`))
  }

  const data = await res.json()
  const confidence = Number(data.confidence)
  return {
    label: data.predicted_word,
    confidence,
    isUnknown: !(confidence >= UNKNOWN_CONFIDENCE_THRESHOLD),
  }
}

/**
 * Lightweight reachability probe for the on-screen connection indicator.
 * Any HTTP response — even a 404, if the backend has no GET /health route —
 * counts as "reachable", since that still proves the tunnel/server is up;
 * only a network-level failure (server down, tunnel closed, DNS failure,
 * CORS block) counts as offline. For a signal that reflects actual service
 * health rather than just "something answered", add a real GET /health
 * route on the backend.
 */
export async function checkBackendHealth(signal) {
  if (!API_URL) return false
  try {
    await fetch(`${API_URL}/health`, { method: 'GET', headers: NGROK_HEADER, signal })
    return true
  } catch {
    return false
  }
}

export function getApiUrl() {
  return API_URL
}
