// The real sites, signed out. A public account stands in for "me".
import { mkdirSync } from 'node:fs'
import { open, panel, seen } from './browser.mjs'
const out = process.env.OUT || 'test/.live'; mkdirSync(out, { recursive: true })
const { ctx, popup, close } = await open()
const pop = await ctx.newPage(); await pop.goto(popup); await pop.fill('#names', 'threads, instagram'); await pop.click('button'); await pop.waitForTimeout(200)
const P = '[data-pressable-container]', A = 'main a[href*="/reel/"], main a[href*="/p/"]'
let bad = 0
const check = async (name, url, sel, want, then) => {
  const p = await ctx.newPage()
  try {
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await p.waitForSelector(sel, { state: 'attached', timeout: 15000 }).catch(() => {}); await p.waitForTimeout(3000)
    if (then) await then(p)
    const all = await p.locator(sel).count(), n = await seen(p, sel), playing = await p.evaluate(() => [...document.querySelectorAll('video')].filter((v) => !v.paused && !v.checkVisibility({ opacityProperty: true, visibilityProperty: true })).length)
    const ok = all > 0 && (want ? n > 0 : n === 0) && !playing
    if (!ok) bad++
    console.log(ok ? 'ok  ' : 'FAIL', name.padEnd(28), `in page ${all}, visible ${n}, hidden videos running ${playing}, panel: ${(await panel(p)).replace(/\n+/g, ' | ')}`)
    await p.screenshot({ path: `${out}/${name.replace(/\W+/g, '-')}.png` })
  } catch (e) { bad++; console.log('FAIL', name, e.message.slice(0, 160)) }
  await p.close()
}
await Promise.all([
  check('threads home', 'https://www.threads.com/', P, false),
  check('threads feed then own', 'https://www.threads.com/', P, true, async (p) => {
    // Whoever is first in the hidden feed becomes "me"; then to their profile without a page load.
    const href = await p.evaluate(() => document.querySelector('[data-pressable-container] a[href^="/@"]').getAttribute('href'))
    await pop.evaluate((n) => chrome.storage.local.set({ names: ['threads', 'instagram', n] }), href.slice(2).toLowerCase())
    await p.evaluate((h) => document.querySelector(`[data-pressable-container] a[href="${h}"]`).click(), href)
    await p.waitForTimeout(5000)
    console.log('     feed to own profile: moved', new URL(p.url()).pathname === href, '| mode', await p.evaluate(() => document.documentElement.dataset.bd), '| leftovers', await p.locator('[data-bd-stale]').count(), '| mine', await p.locator('[data-bd-mine]').count())
  }),
  check('threads own profile', 'https://www.threads.com/@threads', P, true),
  check('threads feed then post', 'https://www.threads.com/', P, true, async (p) => {
    const href = await p.evaluate(() => document.querySelector('[data-pressable-container] a[href*="/post/"]').getAttribute('href'))
    await pop.evaluate(async (n) => { const { names } = await chrome.storage.local.get('names'); await chrome.storage.local.set({ names: [...names, n] }) }, href.split('/')[1].slice(1).toLowerCase())
    await p.evaluate((h) => document.querySelector(`a[href="${h}"]`).click(), href); await p.waitForTimeout(4500)
    const n = await seen(p, `[data-pressable-container] a[href="${href}"]`); if (!n) bad++
    console.log('     the post itself is visible:', n > 0, '| related hidden:', await p.locator('[data-bd-related]').count())
  }),
  check('threads reply by mouse', 'https://www.threads.com/@threads/post/DhlB-5cpRjx', P, true, async (p) => {
    await p.keyboard.press('Escape'); await p.waitForTimeout(600)
    const t = p.locator('a[href*="/post/"]:has(time)').nth(1), href = await t.getAttribute('href')
    await t.click({ timeout: 6000 }); await p.waitForTimeout(4500)
    const n = await seen(p, `[data-pressable-container] a[href="${href}"]`); if (!n) bad++
    console.log('     a stranger’s reply is visible:', n > 0, '| related hidden:', await p.locator('[data-bd-related]').count(), '| related visible:', await seen(p, '[data-bd-related]'))
  }),
  check('threads menu', 'https://www.threads.com/@threads', '[role="navigation"] a[href="/search"]', false, async (p) => console.log('     menu still shows:', (await p.evaluate(() => [...new Set([...document.querySelectorAll('nav svg, [role="navigation"] svg')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('title') || e.getAttribute('aria-label')))])).join(', '))),
  check('threads someone else', 'https://www.threads.com/@nba', P, false),
  check('threads own post', 'https://www.threads.com/@threads/post/DhlB-5cpRjx', P, true, async (p) => {
    await p.keyboard.press('Escape')
    let most = 0, shown = 0
    for (let i = 0; i < 12; i++) { await p.mouse.move(500, 500); await p.mouse.wheel(0, 2500); await p.waitForTimeout(500); most = Math.max(most, await p.locator('[data-bd-related]').count()); shown = Math.max(shown, await seen(p, '[data-bd-related]')) }
    console.log('     related posts marked:', most, '| visible:', shown, '| heading in page:', await p.evaluate(() => document.body.innerText.includes('Related threads') || document.body.textContent.includes('Related threads')))
    if (shown) bad++
    await p.mouse.wheel(0, -40000); await p.waitForTimeout(800)
  }),
  check('threads own then home', 'https://www.threads.com/@threads', P, false, async (p) => { await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('a[href="/"]').click()); await p.waitForTimeout(3500) }),
  check('instagram own profile', 'https://www.instagram.com/instagram/', A, true),
  check('instagram other profile', 'https://www.instagram.com/natgeo/', A, false),
  check('instagram own post', 'https://www.instagram.com/p/DhnuzjmBavF/', 'main video', true),
  check('instagram explore', 'https://www.instagram.com/explore/', 'main a', false),
  check('instagram login', 'https://www.instagram.com/', 'input[type=password]', true),
])
await close(); process.exit(bad ? 1 : 0)
