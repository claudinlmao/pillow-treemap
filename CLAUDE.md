# pillow-treemap

Zero-dependency canvas renderer for 3D-shaded treemaps with 7 built-in themes. Usable from npm-style imports or straight from source via a bundler alias.

## Stack

- TypeScript 5.7, tsup (ESM + CJS + .d.ts), Vite 6 dev server
- Zero production dependencies — all rendering is hand-rolled 2D canvas math
- Tests: tsx + Node test runner

## How to build/run

```bash
npm install
npm run dev          # demo at http://localhost:5173
npm run build        # dist/ (ESM + CJS + types via tsup)
npm run demo:build   # dist-demo/ + offline HTML (vite-plugin-singlefile)
npm test             # unit tests
npm run typecheck    # tsc --noEmit
```

## Key architecture

**Entry:** `src/index.ts` → exports `PillowTreemap<T>`

| File | Purpose |
|------|---------|
| `src/treemap.ts` | Core class: squarified layout, render pipeline, mouse interaction |
| `src/shade.ts` | Ridge-surface accumulation + per-pixel ridge/bevel painters |
| `src/squarify.ts` | Row-shift and aspect-penalty math for the squarified layout |
| `src/sanitize.ts` | Input tree guard (`sanitizeRoot`) |
| `src/format.ts` | `formatBytes` |
| `src/labels.ts` | Leaf label placement (`leafLabelLayout`) and ellipsis truncation (`fitText`) |
| `src/themes.ts` | 7 themes (Catppuccin Mocha, Nord, Tokyo Night, Clean Light, Carbon, Rosé Pine Dawn, Manila) |
| `src/categories.ts` | File extension → category (video/audio/images/code/docs/archives/executables/other) |

**Data flow:**
1. `new PillowTreemap(canvas, tree)` → squarified layout → depth-decaying ridge surface → per-pixel render
2. `resize(w, h)` → sizes canvas; `setTheme()` / `setColorMode()` / `setShading()` live without relayout
3. Mouse: `onHover`, `onExpand` (lazy load), `onOpenFile`; `drillIn(node)` / `drillOut()` for zoom

## Key patterns

- **Pillow shading:** quadratic height surface `h(x,y) = ax·x² + bx·x + ay·y² + by·y` per van Wijk & van de Wetering, "Cushion Treemaps" (InfoVis 1999)
- **Squarified layout:** near-square tiles (Bruls et al. 2000)
- **Color modes:** `'folder-file'` (default, two-tone disk-explorer look) or `'category'` (by extension)
- **Pillow styles:** `'bevel'` (default, crisp lit/shadowed edges) or `'ridge'` (smooth per-pixel)
- **Defaults:** Catppuccin Mocha + folder-file + bevel + centred labels; README images come from `scripts/screenshots.mjs` (run after `npm run demo:build`)
- **Luminance-aware labels:** auto-switch text color for readability
- **Leaf labels:** name and size are one tight block (size dimmer, below the name); a tile too short for two lines shows `name  size` on one line. Text is ellipsis-truncated, never squashed.
- Generic over node type: `PillowTreemap<T extends { name, value, children?, path? }>`

## API Reference

### `PillowTreemap<T extends TreemapNode>`

| Member | Type | Description |
|--------|------|-------------|
| `new PillowTreemap(canvas, opts?)` | constructor | Attach to a canvas element; optionally pass `TreemapOptions` |
| `setData(root)` | `(root: T) => void` | Load or replace the tree; triggers layout + render |
| `resize(w, h)` | `(w: number, h: number) => void` | Set canvas pixel size; must be called on container resize |
| `drillIn(node)` | `(node: T) => void` | Zoom into a directory node |
| `drillOut()` | `() => void` | Pop one drill level |
| `setTheme(theme)` | `(theme: Theme) => void` | Live theme switch — repaints, no layout recompute |
| `setColorMode(mode)` | `(mode: ColorMode) => void` | `'folder-file'` (default) or `'category'` |
| `setShading(s)` | `(s: ShadeStyle) => void` | `'bevel'` (default) or `'ridge'` |
| `setAccentTags(v)` | `(v: boolean) => void` | Per-type corner tags in `folder-file` mode |
| `setLabelAlign(a)` | `(a: LabelAlign) => void` | Leaf labels at `'center'` (default) or `'top-left'` of the tile |
| `onHover` | `((node, x, y) => void) \| null` | Pointer moves over a tile |
| `onExpand` | `((node) => void) \| null` | Single-click on a directory |
| `onOpenFile` | `((path, node) => void) \| null` | Double-click on a file |
| `destroy()` | `() => void` | Remove listeners, cancel RAF |

### Standalone helpers

| Export | Description |
|--------|-------------|
| `sanitizeRoot(root)` | Guards a tree before layout: coerces a missing `name` (would otherwise render the literal label `"undefined"`) and clamps `NaN`/negative `value` to `0`. `setData()` calls this internally — exported for callers who want to pre-validate. |
| `getTheme(name)` | Look up a built-in theme by name; returns `Theme \| undefined` |
| `THEMES` | `Theme[]` — all built-in themes |
| `DEFAULT_THEME` | Catppuccin Mocha |
| `resolveSystemThemeName()` | Returns `'Catppuccin Mocha'` (dark) or `'Clean Light'` based on `prefers-color-scheme` |
| `applyThemeVars(theme)` | Projects theme colors onto CSS variables on `<html>` |
| `categoryForName(filename)` | Maps a filename to a `CategoryKey` |
| `formatBytes(n)` | Formats a byte count to human-readable string |
| `hexToRgb(hex)` | Parse hex color → `[r, g, b]` (0–255) |
| `luminance(r, g, b)` | Relative luminance for WCAG contrast checks |

### Public types

```ts
interface TreemapNode {
  name: string
  value: number
  children?: TreemapNode[]
  path?: string           // passed back via onOpenFile
}

interface TreemapOptions<T> {
  theme?: Theme
  minPx?: number          // skip tiles < this (default 3)
  headerHeight?: number   // dir header strip px (default 20)
  padding?: number        // gap between tiles (default 2)
  fontFamily?: string
  isDir?: (n: T) => boolean
  categoryForNode?: (n: T) => CategoryKey | null
  colorMode?: ColorMode    // 'folder-file' (default) | 'category'
  shading?: ShadeStyle     // 'bevel' (default) | 'ridge'
  accentTags?: boolean
  labelAlign?: LabelAlign  // 'center' (default) | 'top-left'
  animate?: boolean
}

type ColorMode    = 'category' | 'folder-file'
type ShadeStyle = 'ridge' | 'bevel'
type LabelAlign = 'top-left' | 'center'
type CategoryKey  = 'video' | 'audio' | 'images' | 'code' | 'docs' | 'archives' | 'executables' | 'other'
```

## Programmatic Access

Every capability the demo UI exposes is available directly via the class API — no browser required (except for the canvas itself).

### Minimal headless-style usage

```ts
import { PillowTreemap, getTheme } from 'pillow-treemap'

// Create an OffscreenCanvas (Workers / Node with canvas pkg)
const canvas = new OffscreenCanvas(800, 600)
const tm = new PillowTreemap(canvas as unknown as HTMLCanvasElement)
tm.setData({ name: 'root', value: 0, children: [
  { name: 'bigfile.bin', value: 1_000_000 },
] })
tm.resize(800, 600)
```

### Theme enumeration (for a UI picker)

```ts
import { THEMES } from 'pillow-treemap'
THEMES.forEach(t => console.log(t.name, t.isDark ? 'dark' : 'light'))
```

## Known Issues

### HIGH — NaN propagation in squarify strip advance (`treemap.ts` ~561)

When `remainingTotal` reaches zero before all nodes are placed (can happen with very large datasets where floating-point rounding drains the running total early), the advance expression `rowSum / remainingTotal` produces `Infinity` or `NaN`, corrupting all subsequent tile coordinates.

**Guard (not yet applied):**
```ts
// treemap.ts ~561, inside the else branch of aspectPenalty comparison
if (remainingTotal > 0) {
  if (vW >= vH) vx0 += (rowSum / remainingTotal) * vW
  else          vy0 += (rowSum / remainingTotal) * vH
}
```

Symptom: tiles disappear or render at 0,0 for subtrees with many near-zero-value leaves.

### HIGH — `ImageData` out-of-bounds write (`shade.ts` `paintPillow` / `paintBevel`)

`px1 = Math.round(x1)` can exceed `canvasWidth` when a tile's right edge is a fraction above a pixel boundary — `Math.round(canvasWidth - 0.4)` still equals `canvasWidth`. The inner loop then writes beyond the `ImageData` buffer, causing a `RangeError` in strict environments and silent corruption in others.

**Fix (not yet applied):**
```ts
// shade.ts: paintPillow and paintBevel
const px1 = Math.min(canvasWidth, Math.round(x1))
const py1 = Math.min(canvasHeight, Math.round(y1))
```
`canvasWidth`/`canvasHeight` must be threaded into both draw functions from the `render()` call site.

### MEDIUM — `getContext('2d')` non-null assert crash

`const ctx = canvas.getContext('2d')!` throws `TypeError: Cannot read properties of null` when:
- Canvas is already bound to a WebGL context (cannot create a 2d context on the same element)
- Low-memory Safari silently returns `null`

**Mitigation (not yet applied):** add a null check and emit a developer-readable error:
```ts
const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('[pillow-treemap] Failed to get 2d context — canvas may already have a WebGL context')
```

## Debug

- `resize()` must be called manually on container resize — no auto-scale
- Tiles disappear if `minPx` too large for viewport
- `folder-file` mode requires `categoryForNode` function; returns `null` → `'other'`
- Custom nodes must have `name` and `value` — missing either silently breaks layout

## Consuming from source (no npm install)

Point a bundler alias at the source entry and mirror it in `tsconfig.json` `paths`:
```ts
resolve: { alias: { 'pillow-treemap': path.resolve(__dirname, '../pillow-treemap/src/index.ts') } }
```
Do not use `npm link` or the `file:` protocol.

## Tests

`npm test` (tsx + Node test runner; `npm run test:vitest` for the Vitest suite). Run it twice before signing off.

## Repo conventions

- Pin every GitHub Action to a full commit SHA (`uses: owner/action@<40-hex> # vN`).
- No personal data, machine names, local paths, IPs or credentials in commits, docs or code.
- Workspace-specific notes go in `CLAUDE.local.md` (gitignored), never in this file.
