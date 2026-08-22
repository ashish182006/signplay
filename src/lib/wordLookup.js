// Matches a raw label string (predicted_word, as returned by the backend's
// POST /recognize response — see lib/api.js) back to its WORDS config entry,
// tolerant of casing/punctuation differences ("Thank you" vs "thank_you" vs
// "THANK-YOU") — the backend's exact string formatting isn't a contract,
// only the underlying word it means is.

export function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

/** Build a slug -> WORDS-entry lookup map once. */
export function buildWordIndex(words) {
  const index = new Map()
  for (const entry of words) index.set(slugify(entry.word), entry)
  return index
}

/** label: a raw predicted_word string from the backend. Returns the matching WORDS entry, or a minimal fallback if none matches. */
export function findWordForLabel(label, wordIndex) {
  const match = wordIndex.get(slugify(label))
  if (match) return match
  return { word: label, clip: '', motionDesc: '' }
}

/**
 * Displays a WORDS word (or any word-like string, e.g. a raw model label) in
 * the active language, via the words.<slug> translation key — the *sign*
 * never changes, only the label shown for it. Falls back to the original
 * text if it doesn't match a known word (an unrecognized model label, most
 * likely) rather than showing a raw translation key. Takes `t` as a
 * parameter (from useTranslation()) since this file is plain JS, not a
 * component — translation stays a presentation concern, called from
 * components, not baked into shared logic.
 */
export function translateWord(t, word) {
  return t(`words.${slugify(word)}`, { defaultValue: word })
}
