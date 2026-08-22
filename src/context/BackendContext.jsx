import { createContext, useContext, useEffect, useState } from 'react'
import { checkBackendHealth } from '../lib/api'

const BackendContext = createContext(null)

const HEALTH_CHECK_INTERVAL_MS = 15000

/**
 * Tracks whether the recognition backend is reachable, for the on-screen
 * connected/offline indicator (ConnectionStatus). This polling is a
 * heuristic kept fresh in the background — it's not the source of truth for
 * any single recognition attempt; recognizeSequence() in lib/api.js reports
 * its own success/failure independently via reportOutcome() below, so the
 * dot updates immediately from real attempts too, not just on the next poll
 * tick (useful e.g. if an ngrok tunnel dies mid-session).
 */
export function BackendProvider({ children }) {
  const [connected, setConnected] = useState(null) // null = still checking on first mount

  useEffect(() => {
    let cancelled = false
    async function poll() {
      const ok = await checkBackendHealth()
      if (!cancelled) setConnected(ok)
    }
    poll()
    const id = setInterval(poll, HEALTH_CHECK_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [])

  function reportOutcome(ok) {
    setConnected(ok)
  }

  return <BackendContext.Provider value={{ connected, reportOutcome }}>{children}</BackendContext.Provider>
}

export function useBackend() {
  const ctx = useContext(BackendContext)
  if (!ctx) throw new Error('useBackend must be used within BackendProvider')
  return ctx
}
