# Dropping in the real model

The app currently runs in **DEMO MODE** because there's no `model.json` here yet.
Demo mode returns a plausible mock prediction (biased toward the word you're
practicing, with a randomized confidence) so the whole app — meters, dashboard,
achievements — works end to end before training finishes. It's clearly labeled
in the UI so it's never mistaken for a real result.

## To go live

1. Train a sequence classifier on `(30, 164)` inputs — see
   `/src/lib/preprocess.js` for the exact feature layout (also documented in
   the repo root README) and `/extractor/extract_holistic.py` (in the sibling
   `extractor/` project) for the offline pipeline that produced training data
   in that same layout.
2. Convert it with the `tensorflowjs_converter` CLI (`pip install
   tensorflowjs`):
   ```bash
   tensorflowjs_converter --input_format=keras path/to/model.h5 public/model/
   ```
   This writes `model.json` plus one or more `group1-shard*.bin` weight
   files — drop all of them directly into this folder.
3. Replace **`labels.json`** with your training run's actual class-index
   order (the array's position *i* must be the word your model's output
   index *i* means). It doesn't need to use the same casing as
   `src/config/words.js` — `src/lib/wordLookup.js` matches labels to words
   case/punctuation-insensitively — but the **order** matters and must match
   what the model was trained against.
4. Reload the app. `src/lib/tfModel.js` tries `tf.loadLayersModel` against
   this folder on startup; as soon as it finds a real `model.json` it drops
   out of demo mode automatically — no code change needed.

If your export is a **GraphModel** (e.g. converted from a SavedModel) instead
of a Keras **LayersModel**, change the one `tf.loadLayersModel(...)` call in
`src/lib/tfModel.js` to `tf.loadGraphModel(...)` — everything downstream
(the `model.predict(tensor)` call) is compatible with both.
