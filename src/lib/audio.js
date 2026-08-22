// Plays the pre-recorded word-audio clips (see config/audioConfig.js). One
// shared <audio> element is reused across calls so starting a new clip
// always cancels whatever was still playing (no overlapping audio), and a
// short per-clip debounce absorbs accidental duplicate triggers (a
// double-tap on the word, React StrictMode's dev-only double effect
// invocation) without every caller needing to guard against that itself.

import { AUDIO_FILENAMES } from '../config/audioConfig'
import { slugify } from './wordLookup'

const DEBOUNCE_MS = 500

let currentAudio = null
let lastUrl = null
let lastPlayedAt = 0

/** Builds the /audio/<lang>/<file>.mp3 URL for a word (a WORDS word or a raw backend label — both slugify the same), or null if the word isn't in AUDIO_FILENAMES at all. */
export function resolveAudioUrl(word, lang) {
  const filename = AUDIO_FILENAMES[slugify(word)]
  if (!filename) return null
  return `/audio/${lang}/${filename}.mp3`
}

/**
 * Plays the recorded clip for `word` in `lang`. Cancels any clip already
 * playing first. Fails silently (console warning only) if the word has no
 * configured filename, this language doesn't have a clip for it yet, or the
 * file otherwise fails to load/play — clips ship incrementally, so a
 * missing file must never crash the app.
 */
export function playWordAudio(word, lang) {
  const url = resolveAudioUrl(word, lang)
  if (!url) {
    console.warn(`[SignPlay] no audio filename configured for word "${word}"`)
    return
  }

  const now = performance.now()
  if (url === lastUrl && now - lastPlayedAt < DEBOUNCE_MS) return
  lastUrl = url
  lastPlayedAt = now

  if (currentAudio) {
    currentAudio.pause()
    currentAudio.currentTime = 0
  }

  const audio = new Audio(url)
  currentAudio = audio
  audio.addEventListener('error', () => {
    console.warn(`[SignPlay] could not load audio clip (not recorded yet?): ${url}`)
  })
  audio.play().catch((err) => {
    console.warn(`[SignPlay] audio playback failed for ${url}`, err)
  })
}

/** Stops whatever clip is currently playing, if any — e.g. when the user mutes mid-playback. */
export function stopWordAudio() {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.currentTime = 0
    currentAudio = null
  }
}
