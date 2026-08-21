// Thin wrapper around @mediapipe/tasks-vision's HolisticLandmarker for live
// webcam use. Field names and result shape were verified directly against
// MediaPipe's source (not just the docs, which were incomplete/inconsistent
// on this point) — see the comment on extractRawLandmarks() in
// preprocess.js for what that verification found and why it matters.

import { FilesetResolver, HolisticLandmarker } from '@mediapipe/tasks-vision'

// Pinned to the exact version installed (package.json) so the CDN-hosted WASM
// runtime always matches the JS bindings bundled by Vite.
const TASKS_VISION_VERSION = '1.0.1'
const WASM_BASE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VISION_VERSION}/wasm`
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/holistic_landmarker/holistic_landmarker/float16/latest/holistic_landmarker.task'

export async function createHolisticDetector() {
  const vision = await FilesetResolver.forVisionTasks(WASM_BASE_URL)
  const landmarker = await HolisticLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
    runningMode: 'VIDEO',
    minFaceDetectionConfidence: 0.5,
    minFaceSuppressionThreshold: 0.5,
    minFacePresenceConfidence: 0.5,
    outputFaceBlendshapes: false,
    minPoseDetectionConfidence: 0.5,
    minPoseSuppressionThreshold: 0.5,
    minPosePresenceConfidence: 0.5,
    outputPoseSegmentationMasks: false,
    minHandLandmarksConfidence: 0.5,
  })

  let lastTimestampMs = -1

  return {
    /** video: a playing HTMLVideoElement. Returns the raw HolisticLandmarkerResult for this frame. */
    detect(video) {
      let ts = Math.round(performance.now())
      if (ts <= lastTimestampMs) ts = lastTimestampMs + 1
      lastTimestampMs = ts
      return landmarker.detectForVideo(video, ts)
    },
    close() {
      landmarker.close()
    },
  }
}
