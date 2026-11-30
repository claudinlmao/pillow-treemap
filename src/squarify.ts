/** Squarified-layout arithmetic (Bruls, Huizing & van Wijk, 2000). */

// ─── Squarify worst-ratio ─────────────────────────────────────────────────────

/**
 * Area a flushed row occupies: its share `rowSum / remainingTotal` of the free
 * area. If `remainingTotal` has drifted to 0 or below, or the row is all that is
 * left, the row takes the whole free area instead of Infinity/NaN.
 * Always finite and within [0, vArea].
 */
export function rowArea(rowSum: number, remainingTotal: number, vArea: number): number {
  if (!(vArea > 0)) return 0
  if (!(remainingTotal > 0) || rowSum >= remainingTotal) return vArea
  return Math.max(0, (rowSum / remainingTotal) * vArea)
}

/**
 * Compute how far the "free" corner advances after a row is flushed in squarify.
 * The free area shrinks by the row's share `rowSum / remainingTotal` along its
 * longer side. If `remainingTotal` has drifted to 0 (or below) via floating-point
 * subtraction on the final row, `rowSum / remainingTotal` would be Infinity/NaN
 * and poison every subsequent tile's coordinates — so we guard and advance by 0.
 * Returned dx/dy are always finite.
 */
export function rowShift(
  rowSum: number, remainingTotal: number, vW: number, vH: number,
): { dx: number; dy: number } {
  if (!(remainingTotal > 0)) return { dx: 0, dy: 0 }
  const frac = rowSum / remainingTotal
  if (vW >= vH) return { dx: frac * vW, dy: 0 }
  return { dx: 0, dy: frac * vH }
}

export function aspectPenalty(values: number[], rowSum: number, total: number, W: number, H: number): number {
  if (rowSum <= 0 || total <= 0 || W <= 0 || H <= 0) return Infinity
  const area = W * H
  const rowArea = (rowSum / total) * area
  const shorter = Math.min(W, H)
  const strip = rowArea / shorter
  let worst = 0
  for (const v of values) {
    const nodeLen = (v / rowSum) * shorter
    if (nodeLen <= 0) { worst = Infinity; break }
    const r = Math.max(strip / nodeLen, nodeLen / strip)
    if (r > worst) worst = r
  }
  return worst
}
