import { useEffect } from 'react'
import { unlockAudio } from '../lib/audio'

/**
 * Primes audio playback on the very first user interaction anywhere in the
 * app (pointer or keyboard) — browsers block programmatic audio.play()
 * until a genuine user gesture has occurred, and this app's predictions
 * (and their audio) can complete well after any single click's handler has
 * returned, so the unlock has to happen as early and broadly as possible
 * rather than tied to one specific button. See lib/audio.js's unlockAudio()
 * for the full reasoning. Call once, at the app root.
 */
export function useAudioUnlock() {
  useEffect(() => {
    function handleFirstInteraction() {
      unlockAudio()
    }
    document.addEventListener('pointerdown', handleFirstInteraction, { once: true })
    document.addEventListener('keydown', handleFirstInteraction, { once: true })
    return () => {
      document.removeEventListener('pointerdown', handleFirstInteraction)
      document.removeEventListener('keydown', handleFirstInteraction)
    }
  }, [])
}
