// Shared canvas skeleton-drawing code — used by the live camera overlay
// (CameraSkeletonView), the offline reference-clip fallback (SkeletonPlayback),
// and the reference recorder preview. One implementation so all three always
// look the same.

export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
]

// Indices into the 6-point POSE_SUBSET (0 L_SHOULDER, 1 R_SHOULDER,
// 2 L_ELBOW, 3 R_ELBOW, 4 L_WRIST, 5 R_WRIST).
export const POSE_CONNECTIONS = [
  [0, 1], [0, 2], [2, 4], [1, 3], [3, 5],
]

export const COLOR_LEFT = '#3d7db8'
export const COLOR_RIGHT = '#eb6834'
export const COLOR_POSE = '#6b7686'

/** points: array of {x,y} or {x,y,z} in [0,1] normalized image space (or null for "not present"). */
export function drawSkeleton(ctx, points, connections, color, w, h) {
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  ctx.beginPath()
  for (const [a, b] of connections) {
    if (!points[a] || !points[b]) continue
    ctx.moveTo(points[a].x * w, points[a].y * h)
    ctx.lineTo(points[b].x * w, points[b].y * h)
  }
  ctx.stroke()
  ctx.fillStyle = color
  for (const p of points) {
    if (!p) continue
    ctx.beginPath()
    ctx.arc(p.x * w, p.y * h, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}
