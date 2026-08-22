// Filenames for the pre-recorded word-audio clips (your own recordings,
// played back as-is — not synthesized speech, consistent with this app's
// offline-first design: no TTS API call at runtime).
//
// Keyed by the same slug every other word-lookup in this app already uses
// (slugify() from wordLookup.js, e.g. "Thank you" -> "thank_you"), so
// resolving audio for a backend prediction label works exactly like
// translateWord()/findWordForLabel() already do — tolerant of whatever
// casing/spacing the backend's predicted_word happens to use.
//
// The audio FILENAMES themselves are a deliberately different, flatter
// convention (lowercase, no separators at all — "thankyou", not
// "thank_you") per your own naming choice; that's why this map exists
// instead of reusing the slug directly as the filename.
//
// File layout: public/audio/<lang>/<filename>.mp3
//   e.g. public/audio/en/thankyou.mp3, public/audio/hi/thankyou.mp3, public/audio/mr/thankyou.mp3
//
// Adding a language: create public/audio/<lang>/ with these same 10
// filenames — no code change needed, lib/audio.js resolves the path from
// the currently active app language automatically. Adding a word: add a
// row to src/config/words.js AND a row here (same slug).
export const AUDIO_FILENAMES = {
  hello: 'hello',
  thank_you: 'thankyou',
  today: 'today',
  tomorrow: 'tomorrow',
  patience: 'patience',
  positive: 'positive',
  experience: 'experience',
  bye: 'bye',
  good: 'good',
  sentence: 'sentence',
}

// Languages with recorded audio today. Not enforced anywhere — requesting
// audio for a language not listed here just resolves to a URL that 404s,
// which lib/audio.js already handles as a silent, logged no-op. Kept here
// only as documentation of what's actually recorded so far.
export const AUDIO_LANGUAGES = ['en', 'hi', 'mr']
