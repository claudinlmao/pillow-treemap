// ─── Formatting ──────────────────────────────────────────────────────────────────

/**
 * Format a byte count as a short human string (TB/GB/MB/KB/B).
 *
 * Thresholds are the rounding-aware boundaries, not the exact powers of 1000:
 * each tier rounds with toFixed, so a value just below the next power (e.g.
 * 999,999 B → `(999999/1e3).toFixed(0) === "1000"`) must roll over to the next
 * unit rather than render a displayed value of 1000. `999.95eN` is the point at
 * which `toFixed(1)` rounds to 1000.0; `999.5e3` the point at which the KB tier's
 * `toFixed(0)` rounds to 1000.
 */
export function formatBytes(b: number): string {
  if (b >= 999.95e9) return (b / 1e12).toFixed(1) + ' TB'
  if (b >= 999.95e6) return (b / 1e9).toFixed(1)  + ' GB'
  if (b >= 999.5e3)  return (b / 1e6).toFixed(1)  + ' MB'
  if (b >= 1e3)      return (b / 1e3).toFixed(0)  + ' KB'
  return b + ' B'
}
