// Regenerates the README images from the built offline demo, using the library defaults
// (no style controls touched), so the pictures always match what a fresh install renders.
//
//   npm run demo:build
//   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright/index.mjs node scripts/screenshots.mjs
//
// Playwright is not a dependency of this package; point PLAYWRIGHT_MODULE at any install
// (defaults to a bare 'playwright' import).
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, resolve } from 'node:path'
import { mkdirSync } from 'node:fs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const demo = pathToFileURL(resolve(root, 'pillow-treemap-demo.html')).href
const spec = process.env.PLAYWRIGHT_MODULE
const { chromium } = await import(spec ? pathToFileURL(spec).href : 'playwright')

const THEMES = {
  'Catppuccin Mocha': 'catppuccin-mocha', 'Tokyo Night': 'tokyo-night', Nord: 'nord',
  Carbon: 'carbon', 'Clean Light': 'clean-light', 'Rosé Pine Dawn': 'rose-pine-dawn', Manila: 'manila',
}

/** Size the viewport so the canvas comes out exactly w×h CSS px, then capture it. */
async function shoot(page, w, h, out) {
  // Header wrapping depends on width, so converge in a few passes instead of one.
  let vw = w, vh = h + 200
  for (let i = 0; i < 4; i++) {
    await page.setViewportSize({ width: vw, height: vh })
    await page.waitForTimeout(100)
    const r = await page.$eval('#cv', el => { const b = el.getBoundingClientRect(); return { w: b.width, h: b.height } })
    if (Math.round(r.w) === w && Math.round(r.h) === h) break
    vw += Math.round(w - r.w); vh += Math.round(h - r.h)
  }
  await page.mouse.move(0, 0)            // keep the hover glow off the picture
  await page.waitForTimeout(900)         // let the fade-in settle
  await page.locator('#cv').screenshot({ path: out })
  console.log('wrote', out)
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  await page.goto(demo)
  await page.waitForSelector('#cv')

  await shoot(page, 1904, 853, resolve(root, '.github/preview.png'))

  mkdirSync(resolve(root, 'docs/themes'), { recursive: true })
  for (const [name, slug] of Object.entries(THEMES)) {
    await page.selectOption('#theme', name)
    await shoot(page, 1200, 538, resolve(root, `docs/themes/${slug}.png`))
  }
} finally {
  await browser.close()
}
