// Loads the TF.js model from /model/model.json (served from public/model/).
// If it isn't there yet (a 404 — the common case before training finishes),
// this drops into DEMO MODE: predict() returns a plausible mock result
// instead of throwing, so the whole app works end to end. Swapping in a real
// model is a drop-files-in-a-folder change — no code edit required; the only
// line you'd ever need to touch here is loadLayersModel -> loadGraphModel,
// and only if your export is a GraphModel instead of a Keras LayersModel
// (see public/model/README.md).

import * as tf from '@tensorflow/tfjs'
import { FRAME_DIM, flattenSequence } from './preprocess'

export const UNKNOWN_CONFIDENCE_THRESHOLD = 0.5

const MODEL_URL = '/model/model.json'
const LABELS_URL = '/model/labels.json'

export async function loadModel() {
  let labels = []
  try {
    const res = await fetch(LABELS_URL)
    if (res.ok) labels = await res.json()
  } catch {
    // labels.json missing/unreadable — demo mode will fall back to WORDS-derived labels at the call site
  }

  try {
    const model = await tf.loadLayersModel(MODEL_URL)
    return { model, labels, isDemo: false }
  } catch (err) {
    console.warn(
      '[SignPlay] No trained model found at /model/model.json — running in DEMO MODE ' +
        '(see public/model/README.md to go live).',
      err
    )
    return { model: null, labels, isDemo: true }
  }
}

function argmax(arr) {
  let best = 0
  for (let i = 1; i < arr.length; i++) if (arr[i] > arr[best]) best = i
  return best
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}

/** Deterministic-ish mock prediction: usually "correct" (biased toward targetLabel) with a believable confidence spread. */
function demoPredict(labels, targetLabel) {
  const pool = labels.length ? labels : [targetLabel].filter(Boolean)
  const roll = Math.random()

  let label
  let confidence
  if (targetLabel && roll < 0.7) {
    label = targetLabel
    confidence = randomBetween(0.62, 0.97)
  } else if (roll < 0.9) {
    label = pool[Math.floor(Math.random() * pool.length)] ?? targetLabel
    confidence = randomBetween(0.55, 0.85)
  } else {
    // exercise the "below threshold -> unknown" path
    label = pool[Math.floor(Math.random() * pool.length)] ?? targetLabel
    confidence = randomBetween(0.2, 0.48)
  }

  return { label, confidence, isDemo: true }
}

/**
 * modelState: the object returned by loadModel(). sequence: a (30,
 * FRAME_DIM) array of Float32Array from preprocess.processSequence().
 * targetLabel: the label string the learner is currently practicing (used
 * only to bias the demo-mode mock — ignored by a real model). Returns
 * { label, confidence, isUnknown, isDemo }.
 */
export async function predict(modelState, sequence, targetLabel) {
  if (modelState.isDemo || !modelState.model) {
    // small delay so the UI's "predicting..." state is visible, like a real inference would be
    await new Promise((r) => setTimeout(r, randomBetween(300, 650)))
    const { label, confidence } = demoPredict(modelState.labels, targetLabel)
    return { label, confidence, isUnknown: confidence < UNKNOWN_CONFIDENCE_THRESHOLD, isDemo: true }
  }

  const timesteps = sequence.length
  const flat = flattenSequence(sequence)

  const input = tf.tensor3d(flat, [1, timesteps, FRAME_DIM])
  let output
  let probs
  try {
    output = modelState.model.predict(input)
    probs = await output.data()
  } finally {
    input.dispose()
    output?.dispose()
  }

  const idx = argmax(probs)
  const confidence = probs[idx]
  const label = modelState.labels[idx] ?? `class_${idx}`
  return { label, confidence, isUnknown: confidence < UNKNOWN_CONFIDENCE_THRESHOLD, isDemo: false }
}
