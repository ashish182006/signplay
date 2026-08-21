// Single source of truth for every word SignPlay teaches.
//
// - clip: path to a locally-bundled reference video, e.g. "/clips/hello.mp4"
//   (served from public/clips/ — see public/clips/README.md). Fully offline:
//   no network call, works with no internet connection. If the file is
//   missing or fails to load, the Learn view automatically falls back to a
//   skeleton-animation of that word's reference landmark trajectory (see
//   public/references/README.md) instead of showing a broken player.
// - motionDesc: one short plain-language line describing the hand motion,
//   shown as a caption under the reference clip. Leave "" to hide it.
//
// Everything in the app — the word picker, the reference clip, the
// dashboard's per-sign charts, the achievements' "practiced every word"
// badge — reads from this array. Add a word by adding a row here; nothing
// else needs to change.

export const WORDS = [
  { word: 'Hello', clip: '/clips/hello.mp4', motionDesc: '' },
  { word: 'Thank you', clip: '/clips/thank_you.mp4', motionDesc: '' },
  { word: 'Today', clip: '/clips/today.mp4', motionDesc: '' },
  { word: 'Tomorrow', clip: '/clips/tomorrow.mp4', motionDesc: '' },
  { word: 'Patience', clip: '/clips/patience.mp4', motionDesc: '' },
  { word: 'Positive', clip: '/clips/positive.mp4', motionDesc: '' },
  { word: 'Experience', clip: '/clips/experience.mp4', motionDesc: '' },
  { word: 'Bye', clip: '/clips/bye.mp4', motionDesc: '' },
  { word: 'Good', clip: '/clips/good.mp4', motionDesc: '' },
  { word: 'Sentence', clip: '/clips/sentence.mp4', motionDesc: '' },
]

export default WORDS
