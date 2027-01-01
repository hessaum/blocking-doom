import { chromium } from 'playwright-core'
import { createHash } from 'node:crypto'
import { globSync, mkdtempSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
export const exe = process.env.BROWSER || globSync(`${homedir()}/Library/Caches/ms-playwright/chromium-*/chrome-mac-arm64/*.app/Contents/MacOS/*`).at(-1)
// A throwaway profile with only this extension in it.
export async function open() {
  const ext = resolve(import.meta.dirname, '../extension'), profile = mkdtempSync(join(tmpdir(), 'blocking-doom-'))
  const ctx = await chromium.launchPersistentContext(profile, { executablePath: exe, headless: false, viewport: { width: 1200, height: 800 }, ignoreDefaultArgs: ['--disable-extensions'], args: ['--headless=new', '--mute-audio', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] })
  const id = [...createHash('sha256').update(ext).digest('hex').slice(0, 32)].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('')
  return { ctx, popup: `chrome-extension://${id}/popup.html`, close: async () => { await ctx.close(); rmSync(profile, { recursive: true, force: true }) } }
}
// Can a person see any of these?
export const seen = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).length, sel)
export const panel = (page) => page.evaluate(() => document.querySelector('blocking-doom')?.shadowRoot.querySelector('div').innerText || '')
