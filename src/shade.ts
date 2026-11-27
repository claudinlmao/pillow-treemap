/**
 * Per-pixel tile painters. Both write straight into an ImageData buffer:
 * `paintPillow` lights a quadratic height field, `paintBevel` does a flat fill
 * with lit and shadowed edges.
 */

// ─── Pixel-bounds helper ──────────────────────────────────────────────────────

/**
 * Compute the integer pixel span [p0, p1) for a tile edge, clamped to the canvas.
 * `Math.round` can push the far edge one pixel past the buffer (e.g.
 * `round(size - 0.4) === size`), so the upper bound is clamped to `size` and the
 * lower bound to 0. Used by both shading paths to prevent ImageData OOB writes.
 */
export function clampSpan(lo: number, hi: number, size: number): [number, number] {
  const p0 = Math.max(0, Math.round(lo))
  const p1 = Math.min(size, Math.round(hi))
  return [p0, p1]
}

// ─── Ridge surface + per-pixel lighting ──────────────────────────────────────

/** Accumulate a parabolic ridge onto the pillow surface coefficients. */
export function bumpSurface(s: Float64Array, x0: number, y0: number, x1: number, y1: number, h: number) {
  const w = x1 - x0, ht = y1 - y0
  if (w <= 0 || ht <= 0) return
  s[0] -= 4 * h / w;   s[2] += 4 * h / w * (x0 + x1)
  s[1] -= 4 * h / ht;  s[3] += 4 * h / ht * (y0 + y1)
}

/** Draw one pillow tile into ImageData pixels via per-pixel lighting. */
export function paintPillow(
  pixels: Uint8ClampedArray,
  stride: number,
  canvasWidth: number, canvasHeight: number,
  x0: number, y0: number, x1: number, y1: number,
  s: Float64Array,
  rgb: [number, number, number],
  Lx: number, Ly: number, Lz: number,
  Ia: number,
) {
  const Is = 1 - Ia
  const [r, g, b] = rgb
  // Clamp to canvas bounds: Math.round can push the right/bottom edge one pixel
  // past the buffer (e.g. round(W - 0.4) === W), writing into the next row / OOB.
  const [px0, px1] = clampSpan(x0, x1, canvasWidth)
  const [py0, py1] = clampSpan(y0, y1, canvasHeight)

  for (let iy = py0; iy < py1; iy++) {
    const base = iy * stride
    const ny_part = 2 * s[1] * (iy + 0.5) + s[3]
    for (let ix = px0; ix < px1; ix++) {
      const nx = -(2 * s[0] * (ix + 0.5) + s[2])
      const ny = -ny_part
      const len = Math.sqrt(nx * nx + ny * ny + 1)
      let cosa = (nx * Lx + ny * Ly + Lz) / len
      if (cosa < 0) cosa = 0
      const pixel = Is * cosa + Ia
      const idx = (base + ix) << 2
      pixels[idx]     = r * pixel
      pixels[idx + 1] = g * pixel
      pixels[idx + 2] = b * pixel
      pixels[idx + 3] = 255
    }
  }
}

/**
 * disk-explorer-style bevel: a flat color fill with a lit top/left edge and a
 * shadowed bottom/right edge. Crisp and cheap — no per-pixel normal math.
 * `depth` darkens nested tiles slightly so hierarchy still reads in two-tone mode.
 */
export function paintBevel(
  pixels: Uint8ClampedArray, stride: number,
  canvasWidth: number, canvasHeight: number,
  x0: number, y0: number, x1: number, y1: number,
  rgb: [number, number, number], depth: number,
) {
  // Clamp to canvas bounds (see paintPillow): round can overshoot by one pixel.
  const [px0, px1] = clampSpan(x0, x1, canvasWidth)
  const [py0, py1] = clampSpan(y0, y1, canvasHeight)
  const dim = Math.max(0.62, 1 - depth * 0.05)
  const r = rgb[0] * dim, g = rgb[1] * dim, b = rgb[2] * dim
  const bw = (px1 - px0) > 6 && (py1 - py0) > 6 ? 2 : 1
  for (let iy = py0; iy < py1; iy++) {
    const base = iy * stride
    const dt = iy - py0, db = py1 - 1 - iy
    for (let ix = px0; ix < px1; ix++) {
      const dl = ix - px0, dr = px1 - 1 - ix
      let f = 1
      if (Math.min(dl, dt, dr, db) < bw) {
        if (dt <= dl && dt <= dr && dt <= db) f = 1.30      // top edge — lit
        else if (dl <= dr && dl <= db) f = 1.16             // left edge — lit
        else if (db <= dr) f = 0.66                         // bottom edge — shadow
        else f = 0.80                                       // right edge — shadow
      }
      const idx = (base + ix) << 2
      pixels[idx]     = Math.min(255, r * f)
      pixels[idx + 1] = Math.min(255, g * f)
      pixels[idx + 2] = Math.min(255, b * f)
      pixels[idx + 3] = 255
    }
  }
}
