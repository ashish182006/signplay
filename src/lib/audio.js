// Plays the pre-recorded word-audio clips (see config/audioConfig.js)
// automatically on every completed, non-"unknown" prediction — no button,
// no per-play user action. Real recordings, not a runtime TTS API call.
//
// AUTOPLAY UNLOCK: browsers block programmatic audio.play() until the page
// has received a genuine user gesture (click/tap/key) — otherwise the
// promise .play() returns rejects with a NotAllowedError, which is exactly
// what "not playing" from a script-triggered prediction looks like. Two
// details matter for getting this actually working, not just technically
// attempted:
//   1. The unlock has to happen once, early, tied to the FIRST interaction
//      anywhere in the app (see hooks/useAudioUnlock.js) — not deferred
//      until whatever moment a clip first needs to play, since by then
//      there may have been no gesture at all yet.
//   2. Safari/WebKit ties the "unlocked" state to the SPECIFIC
//      HTMLAudioElement instance that was played during that gesture, not
//      just a page-wide flag — a freshly-constructed `new Audio()` later
//      is NOT guaranteed unlocked even on a page that's clearly already
//      been interacted with. So this module keeps exactly ONE shared
//      <audio> element for the app's whole lifetime and reuses it (swapping
//      .src) for every clip, including the silent unlock clip — never
//      constructs a new element per play.
//
// A tiny silent WAV is generated in-memory (not fetched, not a hand-typed
// base64 blob whose bytes I can't independently verify) for the unlock
// step, so there's no extra network asset and no risk of a malformed
// embedded audio literal.

import { AUDIO_FILENAMES } from '../config/audioConfig'
import { slugify } from './wordLookup'

const DEBOUNCE_MS = 500

let sharedAudioEl = null
let unlocked = false
let lastUrl = null
let lastPlayedAt = 0

function buildSilentWavUrl() {
  // Minimal valid WAV: 8kHz mono 8-bit PCM, 1 sample of silence (128 =
  // the midpoint/zero level for unsigned 8-bit PCM). Standard 44-byte
  // RIFF/WAVE/fmt/data header layout.
  const sampleRate = 8000
  const dataSize = 1
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)
  function writeString(offset, str) {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }
  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate, true) // byte rate (1 byte/sample * 1 channel)
  view.setUint16(32, 1, true) // block align
  view.setUint16(34, 8, true) // bits per sample
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)
  view.setUint8(44, 128)
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
}

function getSharedAudioElement() {
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio()
    sharedAudioEl.preload = 'auto'
    sharedAudioEl.addEventListener('error', () => {
      console.warn('[SignPlay][audio] failed to load (missing file / 404, or unsupported format):', sharedAudioEl.currentSrc || sharedAudioEl.src)
    })
  }
  return sharedAudioEl
}

/**
 * Primes the shared audio element for autoplay by playing+pausing a silent
 * clip. MUST be called synchronously from within a genuine user gesture
 * event handler (click/tap/key) to count toward the browser's autoplay
 * policy — see hooks/useAudioUnlock.js, which wires this to the first
 * interaction anywhere in the app. Idempotent: safe to call more than once.
 */
export function unlockAudio() {
  if (unlocked) return
  unlocked = true // set optimistically — the gesture itself is what matters to the browser, not whether this particular play() resolves

  const audio = getSharedAudioElement()
  const silentUrl = buildSilentWavUrl()
  audio.src = silentUrl
  audio
    .play()
    .then(() => {
      audio.pause()
      audio.currentTime = 0
      console.log('[SignPlay][audio] unlocked for autoplay')
    })
    .catch((err) => {
      console.warn('[SignPlay][audio] unlock attempt failed (will still try normal playback later):', err)
    })
    .finally(() => {
      URL.revokeObjectURL(silentUrl)
    })
}

/** Builds the /audio/<lang>/<file>.mp3 URL for a word (a WORDS word or a raw backend label — both slugify the same), or null if the word isn't in AUDIO_FILENAMES at all. */
export function resolveAudioUrl(word, lang) {
  const filename = AUDIO_FILENAMES[slugify(word)]
  if (!filename) return null
  return `/audio/${lang}/${filename}.mp3`
}

/**
 * Plays the recorded clip for `word` in `lang`, automatically — no click
 * required (beyond the one-time autoplay unlock, see unlockAudio() above).
 * Cancels any clip already playing first (single shared element, so this is
 * just pause+reset, no separate bookkeeping needed). Fails silently
 * (console warning only) if the word has no configured filename, this
 * language doesn't have a clip for it yet, or the file otherwise fails to
 * load/play — clips ship incrementally, so a missing file must never crash
 * the app. Always logs the resolved path it's about to request.
 */
export function playWordAudio(word, lang) {
  const url = resolveAudioUrl(word, lang)
  console.log(`[SignPlay][audio] request: word="${word}" lang="${lang}" ->`, url ?? '(no filename configured)')

  if (!url) {
    console.warn(`[SignPlay][audio] no audio filename configured for word "${word}"`)
    return
  }

  const now = performance.now()
  if (url === lastUrl && now - lastPlayedAt < DEBOUNCE_MS) {
    console.log('[SignPlay][audio] debounced duplicate request for', url)
    return
  }
  lastUrl = url
  lastPlayedAt = now

  const audio = getSharedAudioElement()
  audio.pause()
  audio.currentTime = 0
  audio.src = url

  audio
    .play()
    .then(() => {
      console.log('[SignPlay][audio] playing:', url)
    })
    .catch((err) => {
      if (err && err.name === 'NotAllowedError') {
        console.warn(`[SignPlay][audio] BLOCKED by autoplay policy (no user gesture registered yet?) for ${url}`, err)
      } else {
        console.warn(`[SignPlay][audio] playback failed for ${url}`, err)
      }
    })
}

/** Stops whatever clip is currently playing, if any — e.g. on unmounting the practice page. */
export function stopWordAudio() {
  if (sharedAudioEl) {
    sharedAudioEl.pause()
    sharedAudioEl.currentTime = 0
  }
}
