# Reference clips

Drop your own recorded reference clips here, named to match each word's
`clip` path in `src/config/words.js` — e.g. `hello.mp4` for
`{ word: 'Hello', clip: '/clips/hello.mp4', ... }`.

- Compressed ~480p, roughly 0.5–1MB each keeps the whole app's asset
  footprint small (important for rural/low-bandwidth deployment even though
  these files are served from the same origin, not fetched from elsewhere).
- `.mp4` (H.264) plays natively in every evergreen browser without extra
  codec work; that's what `words.js`'s paths assume, but any format the
  `<video>` tag supports works if you rename accordingly.
- **Nothing here is required for the app to run.** A missing clip
  automatically falls back to a skeleton-animation of that word's reference
  trajectory (see `public/references/README.md`) — never a broken player.
  If neither exists yet, the Learn view shows a plain "add a reference"
  placeholder instead.

No build step: these are static files, served as-is, with zero network
dependency once the app is deployed — that's the whole point of moving off
YouTube embeds.
