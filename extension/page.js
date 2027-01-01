(() => {
  const { route, decide, grants, findName, isReserved } = globalThis.BlockingDoom
  const site = location.hostname.includes('threads') ? 'threads' : 'instagram'
  const html = document.documentElement
  const CONTENT = site === 'threads' ? '[role="region"]' : 'main, [role="main"]'
  const POSTS = site === 'threads' ? '[data-pressable-container]' : 'article, main video, main a[href*="/p/"], main a[href*="/reel/"]'
  const uid = () => /(?:^|; )ds_user_id=(\d+)/.exec(document.cookie)?.[1] || null

  let me = new Set(), uids = {}
  let path = location.pathname, here = route(site, path), now = { mode: 'block' }, click = null
  const granted = new Set()
  try { for (const k of JSON.parse(sessionStorage.getItem('blocking-doom') || '[]')) granted.add(k) } catch {}
  const grant = (key) => {
    granted.add(key)
    try { sessionStorage.setItem('blocking-doom', JSON.stringify([...granted].slice(-200))) } catch {}
  }

  // ---- judging the address

  function owner() {
    if (here.owner || here.type !== 'post' || site === 'threads') return here.owner
    // instagram.com/p/… does not say whose it is; the page's own link to itself does.
    const link = document.querySelector('meta[property="og:url"]')?.content
    if (!link) return null
    const r = route(site, link.replace(/^https?:\/\/[^/]+/, ''))
    return r.key === here.key ? r.owner : null
  }

  // Signed out, Instagram's login form lives at the address of the feed.
  const login = () => here.what === 'feed' && !!document.querySelector(':is(main, [role="main"]) input[type="password"]')

  function judge() {
    now = login() ? { mode: 'open' } : decide(site, here, me, granted, owner())
    html.dataset.bd = now.mode
    html.toggleAttribute('data-bd-whole', !!now.whole)
    sort()
    hush()
    panel()
  }

  function moved(type) {
    const to = route(site, location.pathname)
    if (type !== 'traverse' && grants(here, now.mode, to, click)) grant(to.key)
    if (type === 'push' && site === 'instagram') click = null // its viewers move on by themselves
    // The address changes before the page does: what is still there from a blocked page stays hidden.
    const same = path === location.pathname || (to.key && to.key === here.key)
    path = location.pathname
    if (now.mode === 'block' && !same) for (const el of document.querySelectorAll(POSTS)) if (!el.closest('[role="dialog"]')) el.setAttribute('data-bd-stale', '')
    here = to
    judge()
  }

  // ---- sorting the posts on a Threads page

  const POST = '[data-pressable-container]'
  const by = (p) => route(site, p.querySelector('a[href*="/post/"]')?.getAttribute('href') || '')

  function sort() {
    if (site !== 'threads') return
    // The link to the post itself, not the first name: a repost starts with "you reposted".
    if (now.mode === 'filter') for (const p of document.querySelectorAll(POST)) if (!p.parentElement.closest(POST)) p.toggleAttribute('data-bd-mine', me.has(by(p).owner))
    if (now.mode === 'single') related()
  }

  // A post opens with everything under it. Only the section named "Related threads" goes, and never
  // one that holds the post itself: Threads keeps the page you came from, so position tells nothing.
  function related() {
    for (const el of document.querySelectorAll('[role="region"] :is(span, h1, h2, h3)')) {
      if (el.childElementCount || !/^related threads$/i.test(el.textContent.trim()) || el.closest(POST)) continue
      let box = el
      while (box && !box.querySelector(POST)) box = box.parentElement
      const posts = box ? [...box.querySelectorAll(POST)] : []
      if (!posts.some((p) => by(p).key === here.key)) for (const p of posts) p.setAttribute('data-bd-related', '')
    }
  }

  // ---- the site's menu, without the ways into a feed

  const PRESS = 'a, button, [role="button"], [role="link"]'
  // Instagram's Search is a button without an address; only its name tells. An unknown name leaves it showing.
  const SEARCH = new Set('search|suche|suchen|rechercher|recherche|buscar|búsqueda|pesquisar|pesquisa|cerca|zoeken|sök|søg|søk|haku|hae|szukaj|hledat|hľadať|keresés|căutare|caută|поиск|пошук|търсене|αναζήτηση|ara|بحث|جستجو|חיפוש|खोजें|ค้นหา|tìm kiếm|cari|検索|검색|搜索|搜尋|搜寻'.split('|'))
  const LOGO = new Set(['instagram', 'threads'])
  const names = (el) => [el, ...el.querySelectorAll('svg, [aria-label]')].flatMap((e) => [e.getAttribute('aria-label'), e.getAttribute('title'), e.querySelector(':scope > title')?.textContent]).concat(el.textContent).filter(Boolean).map((n) => n.trim().toLowerCase())

  function menus() {
    if (site === 'threads') return [...document.querySelectorAll('nav, [role="navigation"]')]
    // No landmark to go by: the smallest box around the links every version of the menu has.
    const ways = ['a[href="/reels/"]', 'a[href="/"]', 'a[href^="/direct/inbox"]'].map((s) => [...document.querySelectorAll(s)].filter((a) => !a.closest(CONTENT)).at(-1)).filter(Boolean)
    if (ways.length < 2) return []
    let box = ways[0].parentElement
    while (!ways.every((a) => box.contains(a)) || box.querySelectorAll(PRESS).length < 4) { box = box.parentElement; if (!box || box === document.body) return [] }
    return [box]
  }

  function trim() {
    for (const menu of menus()) for (const item of menu.querySelectorAll(PRESS)) {
      if (item.closest(CONTENT) || item.closest('[data-bd-off]')) continue
      const href = item.getAttribute('href')
      const feed = href?.[0] === '/' ? route(site, href).type === 'feed' : names(item).some((n) => SEARCH.has(n))
      if (!feed || names(item).some((n) => LOGO.has(n))) continue
      // Take the empty space around it along.
      let all = item
      while (all.parentElement !== menu && [...all.parentElement.querySelectorAll(PRESS)].every((e) => all.contains(e))) all = all.parentElement
      all.setAttribute('data-bd-off', '')
    }
  }

  // ---- hidden videos must not run

  const hidden = (el) => getComputedStyle(el).getPropertyValue('--bd-hidden').trim() === '1'
  function hush() { for (const v of document.querySelectorAll('video')) if (!v.paused && hidden(v)) v.pause() }
  document.addEventListener('play', (e) => { if (e.target instanceof HTMLMediaElement && hidden(e.target)) e.target.pause() }, true)

  // ---- who is signed in

  function learn(name) {
    const id = uid()
    if (!name || (id && uids[id])) return
    me.add(name)
    if (id) uids[id] = name
    chrome.storage.local.set({ names: [...me], uids })
  }

  function lookInData() {
    const id = uid()
    if (!id || uids[id]) return
    for (const s of document.querySelectorAll('script[type="application/json"]')) {
      if (!s.textContent.includes('"username"')) continue
      try { const name = findName(JSON.parse(s.textContent), id); if (name) return learn(name) } catch {}
    }
  }

  // Failing that: the link with your picture in the site's menu.
  let looked = 0
  function lookInMenu() {
    const id = uid()
    if (!id || uids[id] || document.readyState === 'loading' || Date.now() - looked < 1000) return
    looked = Date.now()
    const shape = site === 'threads' ? /^\/@([\w.]+)\/?$/ : /^\/([\w.]+)\/$/
    for (let box = document.querySelector(site === 'threads' ? 'a[href^="/activity"]' : 'a[href^="/direct/inbox"]')?.parentElement; box && box !== document.body; box = box.parentElement) {
      const names = new Set()
      for (const a of box.querySelectorAll('a[href]')) {
        const name = shape.exec(a.getAttribute('href'))?.[1]?.toLowerCase()
        if (name && !isReserved(name) && !a.closest(CONTENT) && (site === 'threads' || a.querySelector('img'))) names.add(name)
      }
      if (names.size === 1) return learn([...names][0])
      if (names.size) return
    }
  }

  // ---- the panel

  const WORDS = {
    feed: ['Feed hidden'], explore: ['Explore hidden'], reels: ['Reels hidden'], search: ['Search hidden'],
    saved: ['Saved posts hidden'], liked: ['Liked posts hidden'], tagged: ['Tagged posts hidden'], reposts: ['Reposts hidden'],
    story: ['Story hidden', 'It is someone else’s.'], post: ['Post hidden', 'It is someone else’s, and was not opened from your messages or notifications.'],
  }
  let host, drawn
  function panel() {
    const known = [...me], unknown = !known.length
    const kind = now.mode === 'block' ? now.what || 'feed' : now.mode === 'filter' && unknown && uid() ? 'who' : ''
    const mine = uids[uid()] || known[0]
    const state = `${kind}|${mine}|${!!uid()}`
    if (state !== drawn) {
      drawn = state
      host ||= document.createElement('blocking-doom')
      const root = host.shadowRoot || host.attachShadow({ mode: 'open' })
      root.replaceChildren()
      if (kind) {
        const css = document.createElement('style')
        css.textContent = `
          :host { all: initial; position: fixed; inset: 0; z-index: 1; display: grid; place-items: center; pointer-events: none; color-scheme: light dark; }
          :host([corner]) { place-items: end; padding: 20px; z-index: 9999; }
          div { pointer-events: auto; box-sizing: border-box; width: min(340px, calc(100vw - 32px)); padding: 24px; border-radius: 14px;
            background: light-dark(#fff, #1c1c1e); color: light-dark(#111, #f2f2f2); border: 1px solid light-dark(#ddd, #3a3a3c); font: 15px/1.45 system-ui, sans-serif; }
          h1 { font-size: 18px; margin: 0; } p { margin: 6px 0 0; color: light-dark(#555, #b5b5b8); }
          nav { display: grid; gap: 8px; margin-top: 18px; }
          a { display: block; padding: 11px 14px; border-radius: 9px; background: light-dark(#f0f0f1, #2c2c2e); color: inherit; text-decoration: none; font-weight: 550; }
          a:hover { background: light-dark(#e4e4e6, #3a3a3c); } a:focus-visible { outline: 2px solid light-dark(#0057d9, #7ab0ff); outline-offset: 2px; }`
        const box = document.createElement('div')
        const add = (to, tag, text, href) => { const el = document.createElement(tag); el.textContent = text; if (href) el.href = href; to.append(el); return el }
        host.toggleAttribute('corner', kind === 'who')
        const ask = 'Blocking Doom does not know your username yet. Click its toolbar button and type it in.'
        if (kind === 'who') add(box, 'p', ask)
        else {
          const [title, text] = WORDS[kind]
          add(box, 'h1', title)
          if (text) add(box, 'p', text)
          if (kind === 'post' && unknown && uid()) add(box, 'p', ask)
          const nav = add(box, 'nav', '')
          const t = site === 'threads'
          if (!uid()) add(nav, 'a', 'Log in', t ? '/login' : '/accounts/login/')
          if (uid() || !unknown) {
            add(nav, 'a', 'Messages', t ? '/messages' : '/direct/inbox/')
            add(nav, 'a', 'Notifications', t ? '/activity' : '/notifications/')
            if (mine) add(nav, 'a', 'My posts', t ? `/@${mine}` : `/${mine}/`)
          }
        }
        root.append(css, box)
      }
    }
    // Beside the site's body, not in it: the site hides and rebuilds what is its own.
    if (kind && !host.isConnected) html.append(host)
    if (!kind) host?.remove()
  }

  // ---- watching

  const note = (e) => {
    if (!e.isTrusted || (e.type === 'keydown' && e.key !== 'Enter')) return
    const el = e.composedPath().find((n) => n instanceof Element)
    const href = el?.closest('a[href]')?.href
    const to = href && new URL(href).origin === location.origin ? route(site, new URL(href).pathname) : null
    const c = click = { inContent: !!el?.closest(CONTENT), toFeed: to?.type === 'feed' }
    setTimeout(() => { if (click === c) click = null }, 3000)
    // A link may also load a whole new page, where this script starts afresh.
    if (to && grants(here, now.mode, to, c)) grant(to.key)
  }
  addEventListener('click', note, true)
  addEventListener('keydown', note, true)
  navigation.addEventListener('currententrychange', (e) => moved(e.navigationType))

  // Opened in a new tab from a message, a notification or your own profile.
  function fromReferrer() {
    if (here.type !== 'post' || !document.referrer || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return
    const u = new URL(document.referrer)
    if (u.origin !== location.origin) return
    const r = route(site, u.pathname)
    if (r.type === 'app' || (r.type === 'profile' && me.has(r.owner) && decide(site, r, me, granted).mode === 'open')) grant(here.key)
  }

  judge()
  const load = (s) => { me = new Set(s.names || []); uids = s.uids || {} }
  chrome.storage.local.get(['names', 'uids']).then((s) => {
    load(s)
    fromReferrer()
    judge()
    new MutationObserver(() => {
      if (html.dataset.bd !== now.mode || (now.mode === 'block' && (login() || (here.type === 'post' && owner())))) judge()
      else { sort(); panel() }
      trim()
      lookInMenu()
    }).observe(html, { childList: true, subtree: true })
    const ready = () => { lookInData(); lookInMenu(); trim(); judge() }
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', ready); else ready()
  })
  chrome.storage.onChanged.addListener((c) => {
    if (c.names) me = new Set(c.names.newValue || [])
    if (c.uids) uids = c.uids.newValue || {}
    judge()
  })
})()
