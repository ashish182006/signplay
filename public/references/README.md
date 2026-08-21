# Reference trajectories

One JSON file per word, named by its slug (see `src/lib/wordLookup.js`'s
`slugify()`) — e.g. `hello.json` for the word "Hello", `thank_you.json` for
"Thank you". Each file is a plain array of 30 rows × 146 floats: the exact
same normalized layout `src/lib/preprocess.js`'s `processSequence()`
produces for a live attempt (see that file's header for the full layout
spec). Nothing here is required for the app to run — both consumers below
degrade gracefully when a word's file is missing.

## What reads these

- **The Learn view's offline fallback** (`ReferenceClip.jsx` /
  `SkeletonPlayback.jsx`) — plays this as a looping skeleton animation when
  the word has no local video clip in `public/clips/`.
- **Coaching feedback** (`src/lib/coachingSignals.js`) — DTW-aligns a
  learner's attempt against this trajectory to generate the specific,
  directional tips ("raise your hand toward your forehead", "slow down at
  the start", etc.). Without a reference file, coaching falls back to a
  less-specific, motion-only heuristic instead (clearly labeled in the UI).

## How to produce one

Open the app and go to **Reference Recorder** (`/reference-recorder` — not
in the main tab bar, since it's an authoring tool, not something learners
use). Pick a word, record your own cleanest take of the sign using the same
camera + MediaPipe pipeline the live app uses for practice attempts, confirm
it on the skeleton preview, then **Copy JSON** or **Download JSON** and save
it here as `<slug>.json`. Because it reuses the app's own live pipeline
end-to-end, a reference file is guaranteed to be in the right format by
construction — there's no separate export tool whose output format could
drift out of sync with what live attempts produce.
