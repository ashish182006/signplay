# Word audio clips

Drop your own recorded pronunciation clips here, one `.mp3` per word per
language — the app plays these back directly (recorded audio, not
synthesized speech), fully offline once bundled, same as the reference
clips and fonts elsewhere in `public/`.

## Exact folder structure and filenames

```
public/audio/
├── en/
│   ├── hello.mp3
│   ├── thankyou.mp3
│   ├── today.mp3
│   ├── tomorrow.mp3
│   ├── patience.mp3
│   ├── positive.mp3
│   ├── experience.mp3
│   ├── bye.mp3
│   ├── good.mp3
│   └── sentence.mp3
├── hi/
│   └── (same 10 filenames)
└── mr/
    └── (same 10 filenames)
```

The filenames are lowercase with no separators — note **`thankyou.mp3`**,
not `thank_you.mp3` — per `src/config/audioConfig.js`'s `AUDIO_FILENAMES`
map, which is the single source of truth for these names. If you ever
rename a word or add a new one, update that file (and `src/config/words.js`)
together.

## Nothing here is required for the app to run

A missing file just means that word plays no audio — `src/lib/audio.js`
logs a console warning and moves on, it never crashes or blocks the rest of
the practice flow. That's deliberate: you're expected to add these
incrementally, language by language, word by word.

## Adding a 4th language

Create a new `public/audio/<lang-code>/` folder with these same 10
filenames — no code change needed. `src/lib/audio.js` resolves the path
from whichever language is currently active in the language switcher
(`en`, `hi`, `mr`, or any of the app's other UI languages — if a language
has no folder here, that word simply doesn't speak yet, same graceful
no-op as a missing individual file).
