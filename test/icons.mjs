// Draws the toolbar icons: one post kept, the rest of the grid faded.
import { chromium } from 'playwright-core'
import { exe } from './browser.mjs'
const b = await chromium.launch({ executablePath: exe, headless: false, args: ['--headless=new'] })
const p = await b.newPage()
for (const s of [16, 48, 128]) {
  await p.setViewportSize({ width: s, height: s })
  const sq = (x, y, o) => `<rect x="${x}" y="${y}" width="40" height="40" rx="9" fill="#fff" opacity="${o}"/>`
  await p.setContent(`<body style="margin:0"><svg style="display:block" width="${s}" height="${s}" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#14532d"/>${sq(20, 20, 1)}${sq(68, 20, .28)}${sq(20, 68, .28)}${sq(68, 68, .28)}</svg>`)
  await p.screenshot({ path: new URL(`../extension/icons/${s}.png`, import.meta.url).pathname, omitBackground: true })
}
await b.close()
