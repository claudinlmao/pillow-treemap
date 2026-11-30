/**
 * pillow-treemap — a zero-dependency, framework-agnostic pillow treemap
 * for HTML canvas, with a built-in switchable theme system.
 *
 * @packageDocumentation
 */

export { PillowTreemap, formatBytes, clampSpan, rowShift, rowArea, sanitizeRoot, leafLabelLayout, fitText } from './treemap'
export type { TreemapNode, TreemapOptions, ColorMode, ShadeStyle, LabelAlign } from './treemap'

export {
  THEMES, DEFAULT_THEME, CATEGORY_KEYS,
  getTheme, resolveSystemThemeName, applyThemeVars,
  hexToRgb, luminance,
} from './themes'
export type { Theme, SurfaceParams, CategoryKey } from './themes'

export { categoryForName } from './categories'
