// Thin wrapper around @mediapipe/tasks-vision's HolisticLandmarker for live
// webcam use. Field names and result shape were verified directly against
// MediaPipe's source (not just the docs, which were incomplete/inconsistent
// on this point) — see the comment on extractRawLandmarks() in
// preprocess.js for what that verification found and why it matters.
//
// MIRRORING: MediaPipe's hand/pose handedness classification assumes the
// input frame is mirrored (selfie-style) — see MediaPipe's own Hands docs:
// "handedness is determined assuming the input image is mirrored... if it
// is not the case, please swap the handedness output." The training clips
// this app's model was trained on came out of a phone's front camera, which
// saves selfie video pre-mirrored — so training fed MediaPipe the mirrored
// input it expects, and got correct left/right labels. This app's raw
// getUserMedia stream is NOT pixel-mirrored (only the on-screen <video>
// preview is CSS-mirrored, which doesn't touch what MediaPipe analyzes), so
// without correcting for this, MediaPipe reports left/right backwards here
// relative to training — confirmed live: a raised right hand was labeled
// "left". Fixed below by mirroring the frame onto an offscreen canvas
// before detection, so MediaPipe sees the same convention training did —
// this corrects both hand blocks and the pose block's shoulder/elbow/wrist
// pairs together, since all of them come from the same mirrored detection
// pass. Only the detection input changes; the 146-feature layout in
// preprocess.js is untouched.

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

  // Offscreen canvas the raw video frame gets mirrored onto before
  // detection — see the MIRRORING comment above. Reused/resized across
  // frames rather than recreated, to avoid an allocation every detect() call.
  const mirrorCanvas = document.createElement('canvas')
  const mirrorCtx = mirrorCanvas.getContext('2d')

  return {
    /** video: a playing HTMLVideoElement. Returns the raw HolisticLandmarkerResult for this frame's mirrored input. */
    detect(video) {
      let ts = Math.round(performance.now())
      if (ts <= lastTimestampMs) ts = lastTimestampMs + 1
      lastTimestampMs = ts

      const w = video.videoWidth
      const h = video.videoHeight
      if (mirrorCanvas.width !== w) mirrorCanvas.width = w
      if (mirrorCanvas.height !== h) mirrorCanvas.height = h
      mirrorCtx.save()
      mirrorCtx.scale(-1, 1)
      mirrorCtx.drawImage(video, -w, 0, w, h)
      mirrorCtx.restore()

      return landmarker.detectForVideo(mirrorCanvas, ts)
    },
    close() {
      landmarker.close()
    },
  }
}
