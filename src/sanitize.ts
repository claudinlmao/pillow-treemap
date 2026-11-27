import type { TreemapNode } from './treemap'

// ─── Input validation ─────────────────────────────────────────────────────────

/**
 * Validate and normalise a root node before layout.
 *
 * Guards two silent-failure modes:
 * - `name` missing / undefined → replaced with `"(unnamed)"` so labels never
 *   render the string `"undefined"`.
 * - `value` missing, NaN, or negative → clamped to 0 so downstream arithmetic
 *   sees a safe zero rather than NaN/negative, which would corrupt the layout.
 *
 * Children are not recursively validated here for performance; the squarify
 * loop already skips `value <= 0` leaves.
 */
export function sanitizeRoot<T extends TreemapNode>(root: T): T {
  const name = (root.name != null && String(root.name) !== 'undefined')
    ? root.name
    : '(unnamed)'
  const value = (typeof root.value === 'number' && isFinite(root.value) && root.value >= 0)
    ? root.value
    : 0
  if (name === root.name && value === root.value) return root
  return { ...root, name, value }
}
