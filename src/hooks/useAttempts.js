import { useCallback, useEffect, useState } from 'react'
import { loadAttempts, saveAttempt, clearAttempts as clearStorage } from '../lib/storage'
import { deriveProgress } from '../lib/progress'

const STORAGE_KEY = 'signplay:attempts:v1'

/** Reactive wrapper around the localStorage attempt log + derived progress. */
export function useAttempts() {
  const [attempts, setAttempts] = useState(() => loadAttempts())

  // Picks up changes made in another browser tab (e.g. dashboard open in one
  // tab while practicing in another).
  useEffect(() => {
    function onStorage(e) {
      if (!e.key || e.key === STORAGE_KEY) setAttempts(loadAttempts())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const addAttempt = useCallback((record) => {
    const updated = saveAttempt(record)
    setAttempts(updated)
    return updated
  }, [])

  const clearAttempts = useCallback(() => {
    clearStorage()
    setAttempts([])
  }, [])

  return { attempts, progress: deriveProgress(attempts), addAttempt, clearAttempts }
}
