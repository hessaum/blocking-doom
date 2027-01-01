// A stand-in for the signed-in sites, at their real addresses: the extension cannot tell the difference.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { open, panel, seen } from './browser.mjs'

const app = (site) => `<!doctype html><html><head><meta charset="utf-8"><style>svg { width: 24px; height: 24px }</style>OG</head><body><div id="root"></div>
<script type="application/json">{"x":[{"pk":"1","username":"stranger"}],"viewer":{"pk":"42","username":"NAME"}}</script>
<script>
const T = ${site === 'threads'}, me = 'me.myself'
const post = (who, code, more = '') => T
  ? '<div data-pressable-container="true" class="post ' + (who === me ? 'mine' : 'other') + '">' + more + '<a href="/@' + who + '">' + who + '</a> <a href="/@' + who + '/post/' + code + '"><time>1h</time></a> words</div>'
  : '<article class="post ' + (who === me ? 'mine' : 'other') + '"><a href="/' + who + '/">' + who + '</a> words <video class="vid" muted loop></video></article>'
const tile = (who, code) => '<a class="tile ' + (who === me ? 'mine' : 'other') + '" href="/' + who + '/p/' + code + '/"><img width=50 height=50 alt=""></a>'
function view() {
  const p = location.pathname.split('/').filter(Boolean)
  if (T) {
    const wrap = (h) => '<div role="region" aria-label="Column body">' + h + '</div>'
    if (!p.length || p[0] === 'search') return wrap(post('a', 'A1') + post('b', 'B1'))
    if (p[0] === 'activity') return wrap('<div data-pressable-container="true" class="note"><a href="/@fan/post/R1">fan replied</a></div>')
    if (p[0] === 'messages') return wrap('<div class="msg">hi <a class="shared" href="/@b/post/B7">a post</a></div>')
    if (p[1] === 'post') return wrap('<div class="bar">Back</div><div>' + post(p[0].slice(1), p[2]) + '<div><span>Top, View activity</span>' + post('fan', 'R1') + post('fan2', 'R2') + '</div></div><div class="rel"><span>Related threads</span>' + post('z', 'Z1') + '</div>')
    return wrap('<header>' + p[0] + '</header>' + post(p[0].slice(1), 'M1') + post('b', 'B9', '<a href="/' + p[0] + '">' + p[0] + '</a> reposted '))
  }
  if (!p.length) return '<main role="main"><div class="tray"><a href="/stories/a/1/">story</a></div>' + post('a', 'A1') + post('b', 'B1') + '</main>'
  if (p[0] === 'direct') return '<main role="main"><div class="msg">hi <div role="button" class="shared" data-go="/p/B7/">a post</div><div role="button" class="sharedreel" data-go="/reels/C7/">a reel</div><video class="msgvid" muted loop></video></div></main>'
  if (p[0] === 'explore' || p[0] === 'notifications') return '<main role="main">' + tile('a', 'A2') + '</main>'
  if (p[0] === 'reels' || p[0] === 'stories') return '<section>' + '<video class="vid" muted loop></video><button class="next" data-go="' + (p[0] === 'reels' ? '/reels/NEXT/' : '/stories/other/99/') + '">next</button></section>'
  if (['p', 'reel'].includes(p[0]) || p[1] === 'p') return '<main role="main">' + post(p[1] === 'p' ? p[0] : 'whoever', 'X') + '<div>More posts from' + tile('a', 'A5') + '</div></main>'
  return '<main role="main"><div><header>' + p[0] + ' <button class="ring" data-go="/stories/' + p[0] + '/5/">ring</button></header><div class="tabs">tabs</div><div>' + tile(p[0], 'M1') + tile(p[0], 'M2') + '</div></div></main>'
}
const menu = T
  ? '<nav><a class="logo" href="/"><svg role="img" title="Threads"></svg></a><a class="home" href="/"><svg role="img" title="Home"></svg></a><a href="/search">Search</a><a href="/activity">Activity</a><a href="/messages">Messages</a><a href="/@me.myself">Profile</a></nav>'
  : '<div class="side"><a class="logo" href="/"><svg aria-label="Instagram"></svg></a><div class="menu">' + [
      '<a class="home" href="/"><svg aria-label="Home"></svg></a>', '<a href="/reels/"><svg aria-label="Reels"></svg></a>', '<a href="/direct/inbox/"><svg aria-label="Messages"></svg>4</a>',
      '<a class="find" href="#" role="link"><svg aria-label="SEARCHWORD"></svg></a>', '<a href="/explore/"><svg aria-label="Explore"></svg></a>', '<a class="bell" href="#" role="link"><svg aria-label="Notifications"></svg></a>',
      '<a href="/accounts/insights/"><svg aria-label="Dashboard"></svg></a>', '<a href="/me.myself/"><img width=20 height=20 alt="">Profile</a>', '<a class="make" href="#" role="link"><svg aria-label="New post"></svg></a>',
    ].map((a) => '<div class="item" style="height:40px"><span>' + a + '</span></div>').join('') + '</div></div><div class="drawer"></div>'
document.querySelector('#root').innerHTML = menu + '<div id="old" style="display:none"></div><div id="page"></div>'
const film = async () => { const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d'); setInterval(() => x.fillRect(Math.random() * 40, 0, 5, 40), 50); const s = c.captureStream(20); for (const v of document.querySelectorAll('video')) { v.srcObject = s; v.play().catch(() => {}) } }
// Threads keeps the page you came from, out of sight, in front of the new one.
const draw = () => {
  const page = document.querySelector('#page')
  if (T && page.firstChild) { document.querySelector('#old').replaceChildren(...page.childNodes) }
  page.innerHTML = view(); film()
}
// Like the real thing: the address first, the page a moment later.
const go = (u) => { history.pushState({}, '', u); setTimeout(() => { draw(); if (u === '/reels/') setTimeout(() => { history.replaceState({}, '', '/reels/AUTO/'); draw() }, 30) }, 150) }
addEventListener('popstate', draw)
addEventListener('click', (e) => {
  if (e.target.closest('.bell')) return document.querySelector('.drawer').innerHTML = '<div class="note">x liked <a class="mentioned" href="/p/N1/"><img width=40 height=40 alt=""></a></div>'
  if (e.target.closest('a[href="#"]')) return e.preventDefault()
  const a = e.target.closest('a[href^="/"],[data-go]'); if (!a || e.metaKey) return
  e.preventDefault(); go(a.dataset.go || a.getAttribute('href'))
})
draw()
</script></body></html>`

let b, ctx
const html = { og: '', name: 'Me.Myself', search: 'Search' }
before(async () => {
  b = await open(); ctx = b.ctx; ctx.setDefaultTimeout(5000)
  for (const site of ['instagram', 'threads']) await ctx.route(`https://www.${site}.com/**`, (r) => r.fulfill({ contentType: 'text/html', body: app(site).replace('OG', html.og).replace('NAME', html.name).replace('SEARCHWORD', html.search) }))
  await ctx.addCookies(['instagram', 'threads'].map((s) => ({ name: 'ds_user_id', value: '42', domain: `.${s}.com`, path: '/', secure: true })))
})
after(() => b.close())
const visit = async (url) => { const p = await ctx.newPage(); await p.goto(`https://www.${url}`); await p.waitForTimeout(250); return p }
const tap = async (p, sel, wait = 450) => { await p.click(sel); await p.waitForTimeout(wait) }
const count = async (p, sel, n, why = sel) => assert.equal(await seen(p, sel), n, `${why} at ${p.url()}`)
const running = (p) => p.evaluate(() => [...document.querySelectorAll('video')].filter((v) => !v.paused).length)
const IG = 'instagram.com', TH = 'threads.com'

test('Instagram: the feed is gone, the menu stays, the name is found', async () => {
  const p = await visit(`${IG}/`)
  await count(p, 'article, .tray, video', 0); await count(p, '.menu a', 5)
  assert.equal(await running(p), 0)
  const text = await panel(p)
  for (const w of ['Feed hidden', 'Messages', 'Notifications', 'My posts']) assert.match(text, new RegExp(w))
  const pop = await ctx.newPage(); await pop.goto(b.popup); await pop.waitForTimeout(100)
  assert.equal(await pop.inputValue('#names'), 'me.myself')
  await pop.close(); await p.close()
})
test('Instagram: own profile and posts show, other profiles keep only the header', async () => {
  const p = await visit(`${IG}/me.myself/`)
  await count(p, '.tile', 2); assert.equal(await panel(p), '')
  await tap(p, '.tile'); await count(p, 'article', 1, 'own post'); await count(p, '.tile', 0, 'more posts')
  await p.goto(`https://www.${IG}/other/`); await p.waitForTimeout(250)
  await count(p, 'header', 1); await count(p, '.tile, .tabs', 0)
  await tap(p, '.ring'); await count(p, 'video', 0, 'story of someone else'); assert.match(await panel(p), /Story hidden/)
  await p.close()
})
test('Instagram: explore and reels are gone, however they are reached', async () => {
  for (const path of ['/explore/', '/reels/', '/reels/ABC/', '/p/ABC/', '/stories/other/1/']) { const p = await visit(IG + path); await count(p, '#root *', 0); assert.equal(await running(p), 0); await p.close() }
  const p = await visit(`${IG}/`)
  await p.evaluate(() => go('/reels/')); await p.waitForTimeout(450); assert.match(p.url(), /AUTO/); await count(p, 'video', 0); assert.equal(await running(p), 0)
  await p.close()
})
test('Instagram: what is in messages opens, and nothing after it', async () => {
  const p = await visit(`${IG}/direct/t/1/`)
  await count(p, '.msg, .msgvid', 2); assert.equal(await running(p), 1)
  await tap(p, '.shared'); await count(p, 'article, article video', 2); await count(p, '.tile', 0)
  await p.reload(); await p.waitForTimeout(250); await count(p, 'article', 1, 'after a reload')
  await p.goBack(); await p.waitForTimeout(250); await count(p, '.msg', 1)
  await tap(p, '.sharedreel'); await count(p, 'video', 1); await tap(p, '.next'); await count(p, 'video', 0, 'the next reel')
  await p.close()
})
test('Instagram: a notification opens from the drawer over the hidden feed', async () => {
  const p = await visit(`${IG}/`)
  await tap(p, '.bell', 100); await count(p, '.mentioned', 1); await tap(p, '.mentioned'); await count(p, 'article', 1)
  await p.close()
})
test('Instagram: /p/ on a direct visit shows if it is yours', async () => {
  for (const [who, n] of [['me.myself', 1], ['other', 0]]) {
    html.og = `<meta property="og:url" content="https://www.instagram.com/${who}/p/ZZ${n}/">`
    const p = await visit(`${IG}/p/ZZ${n}/`); await count(p, 'article', n, who); await p.close()
  }
  html.og = ''
})
test('Threads: feed and search are gone, own posts show without reposts', async () => {
  const p = await visit(`${TH}/`)
  await count(p, '.post', 0); await count(p, 'nav a', 4); await count(p, '.home, nav a[href="/search"]', 0); await count(p, '.logo', 1); assert.match(await panel(p), /Feed hidden/)
  await p.evaluate(() => go('/search')); await p.waitForTimeout(450); await count(p, '.post', 0)
  await tap(p, 'a[href="/@me.myself"]'); await count(p, '.mine', 1); await count(p, '.other', 0, 'repost')
  await tap(p, '#page .mine time'); await count(p, '.mine', 1); await count(p, '.other', 2, 'replies only, not the related one')
  await tap(p, '#page .other time'); await count(p, '.post', 3, 'a reply, opened')
  await p.goto(`https://www.${TH}/@b`); await p.waitForTimeout(250); await count(p, 'header', 1); await count(p, '.post', 0)
  await p.close()
})
test('Threads: activity and messages work', async () => {
  const p = await visit(`${TH}/`)
  await tap(p, 'a[href="/activity"]'); await count(p, '.note', 1)
  await tap(p, '#page .note a'); await count(p, '#page a[href="/@fan/post/R1"]', 2, 'the reply itself'); await count(p, '.post', 3)
  await tap(p, 'a[href="/messages"]'); await count(p, '.msg', 1); await tap(p, '#page .shared'); await count(p, '.post', 3)
  await tap(p, 'a[href="/@me.myself"]')
  await p.evaluate(() => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.innerHTML = post('fan', 'R1') + '<textarea></textarea>'; document.body.append(d) })
  await count(p, '[role=dialog] .post', 1, 'the post you are replying to')
  await p.goto(`https://www.${TH}/@b/post/B8`); await p.waitForTimeout(250); await count(p, '.post', 0, 'typed in by hand')
  await p.close()
})
test('Instagram: signed out, the login form at the feed address is usable', async () => {
  const form = '<!doctype html><body><div role="main"><form><input name="u"><input type="password"><button>Log in</button></form></div>'
  await ctx.route('https://www.instagram.com/?login', (r) => r.fulfill({ contentType: 'text/html', body: form }))
  const p = await visit(`${IG}/?login`); await count(p, 'input', 2); assert.equal(await panel(p), ''); await p.close()
})
test('Instagram: the menu loses Home, Reels, Search and Explore, without gaps', async () => {
  for (const word of ['Search', '検索', 'Suche']) {
    html.search = word
    const p = await visit(`${IG}/direct/inbox/`)
    await count(p, '.home, .find, .menu a[href="/reels/"], .menu a[href="/explore/"]', 0, word)
    await count(p, '.logo, .bell, .make, .menu a[href="/direct/inbox/"], .menu a[href="/me.myself/"], .menu a[href="/accounts/insights/"]', 6, word)
    assert.equal(await p.evaluate(() => document.querySelector('.menu').offsetHeight), 5 * 40)
    await p.close()
  }
  html.search = 'Something new'
  const p = await visit(`${IG}/`); await count(p, '.find, .bell', 2, 'an unknown name hides nothing'); await p.close()
  html.search = 'Search'
})
test('no glimpse: a feed never shows while the page is changing', async () => {
  const p = await visit(`${IG}/`)
  await p.evaluate(() => { window.glimpse = 0; const look = () => { for (const e of document.querySelectorAll('.other, article')) if (e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) window.glimpse++; requestAnimationFrame(look) }; look() })
  for (const href of ['/me.myself/', '/', '/direct/inbox/', '/', '/me.myself/']) await tap(p, href === '/' ? '.logo' : `.menu a[href="${href}"]`)
  assert.equal(await p.evaluate(() => window.glimpse), 0); await count(p, '.tile', 2)
  await p.close()
})
test('unknown name: says so, and the popup fixes it', async () => {
  const pop = await ctx.newPage(); await pop.goto(b.popup)
  await pop.fill('#names', ''); await pop.click('button'); await pop.waitForTimeout(100)
  const p = await visit(`${IG}/me.myself/`)
  await count(p, '.tile', 0); assert.match(await panel(p), /does not know your username/)
  await pop.fill('#names', 'bad name!'); await pop.click('button'); assert.match(await pop.textContent('output'), /not a username/)
  await pop.fill('#names', '@Me.Myself, second_one'); await pop.click('button'); await p.waitForTimeout(200)
  await count(p, '.tile', 2); assert.equal(await panel(p), ''); assert.equal(await pop.inputValue('#names'), 'me.myself, second_one')
  await pop.close(); await p.close()
})
