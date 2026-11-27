// Label placement for leaf tiles. Pure geometry, so it is unit-testable without a canvas.

/** Where leaf-tile labels sit: the top-left corner, or centred in the tile. */
export type LabelAlign = 'top-left' | 'center'

export interface LeafLabel {
  /** `two` = name over size, `one` = "name  size" on one line, `none` = tile too small. */
  mode: 'two' | 'one' | 'none'
  x: number
  textAlign: 'left' | 'center'
  nameY: number
  sizeY: number
  nameFs: number
  sizeFs: number
  maxW: number
}

const NONE: LeafLabel = { mode: 'none', x: 0, textAlign: 'left', nameY: 0, sizeY: 0, nameFs: 0, sizeFs: 0, maxW: 0 }

/**
 * Lay out the name and size of a leaf tile. Coordinates are in buffer pixels (`dpr` scales
 * every threshold). The name and size are one tight block, so they stay together however
 * tall the tile is, instead of drifting apart as fixed fractions of its height.
 */
export function leafLabelLayout(
  x0: number, y0: number, w: number, h: number, dpr: number, align: LabelAlign,
): LeafLabel {
  if (w <= 30 * dpr || h <= 11 * dpr) return NONE
  const pad = 3 * dpr
  const center = align === 'center'
  const x = center ? x0 + w / 2 : x0 + pad
  const textAlign = center ? 'center' : 'left'
  const maxW = w - 2 * pad

  const nameFs = 10 * dpr, sizeFs = 9 * dpr, gap = 2 * dpr
  const block = nameFs + gap + sizeFs
  if (h >= block + 2 * pad) {
    const top = center ? y0 + (h - block) / 2 : y0 + pad + 1 * dpr
    return { mode: 'two', x, textAlign, maxW, nameFs, sizeFs,
      nameY: top + nameFs / 2, sizeY: top + nameFs + gap + sizeFs / 2 }
  }
  const fs = Math.min(10 * dpr, h - 2 * dpr)
  const y = center ? y0 + h / 2 : y0 + pad + fs / 2
  return { mode: 'one', x, textAlign, maxW, nameFs: fs, sizeFs: fs, nameY: y, sizeY: y }
}

/**
 * Shorten `s` with an ellipsis until it fits `maxW` at the context's current font. Labels are
 * truncated rather than passed through fillText's maxWidth, which squashes glyphs sideways.
 */
export function fitText(measure: (s: string) => number, s: string, maxW: number): string {
  if (maxW <= 0) return ''
  if (measure(s) <= maxW) return s
  let lo = 0, hi = s.length
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (measure(s.slice(0, mid) + '…') <= maxW) lo = mid
    else hi = mid - 1
  }
  return lo === 0 ? '' : s.slice(0, lo) + '…'
}
