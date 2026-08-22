import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'signplay:tts-enabled'

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw === null ? true : raw === 'true'
  } catch (err) {
    console.warn('[SignPlay] could not read TTS preference from localStorage', err)
    return true
  }
}

/** Whether auto-play word audio is on, persisted in localStorage. Defaults to on. Returns [enabled, toggle]. */
export function useTtsEnabled() {
  const [enabled, setEnabled] = useState(readStored)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(enabled))
    } catch (err) {
      console.warn('[SignPlay] could not save TTS preference to localStorage', err)
    }
  }, [enabled])

  const toggle = useCallback(() => setEnabled((v) => !v), [])

  return [enabled, toggle]
}
