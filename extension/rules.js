// What an address is, and what may be shown there. No page access in here, so it can be tested on its own.
globalThis.BlockingDoom = (() => {
  const set = (s) => new Set(s.split(' '))
  const IG_APP = set('direct accounts notifications your_activity archive settings create emails legal about help session challenge oauth consent auth_platform professional_dashboard insights ad_center ads ad_tools payments monetization meta_verified two_factor web qr nametag privacy terms branded_content partnership_ads creator_marketplace logout data_download family_center supervision')
  const IG_FEEDS = set('explore popular reels channel tags locations topics audio igtv guides directory share')
  const TH_APP = set('activity messages direct insights settings login logout reset_password signup intent accounts legal about privacy terms oauth challenge consent drafts scheduled')
  const post = (key, owner = null, kind = 'post') => ({ type: 'post', key, owner, kind })

  function instagram([a, b, c]) {
    if (!a) return { type: 'feed', what: 'feed' }
    if (['p', 'reel', 'tv'].includes(a) && b) return post(b)
    if (a === 'reels' && b && b !== 'audio') return post(b, null, 'reels')
    if (a === 'stories' && b === 'highlights' && c) return post(`highlight:${c}`, null, 'highlight')
    if (a === 'stories' && b) return post(`story:${b}/${c || ''}`, b, 'story')
    if (a === 'your_activity' && b === 'interactions' && c === 'likes') return { type: 'list', what: 'liked' }
    if (IG_APP.has(a)) return { type: 'app' }
    if (IG_FEEDS.has(a) || a === 'stories') return { type: 'feed', what: a === 'reels' ? 'reels' : 'explore' }
    if (['p', 'reel'].includes(b) && c) return post(c, a)
    return { type: 'profile', owner: a, tab: b || '' }
  }

  function threads([a, b, c]) {
    if (!a) return { type: 'feed', what: 'feed' }
    if (a[0] === '@') return b === 'post' && c ? post(c, a.slice(1)) : { type: 'profile', owner: a.slice(1), tab: b || '' }
    if (a === 't' && b) return post(b)
    if (TH_APP.has(a)) return { type: 'app' }
    return { type: 'feed', what: { search: 'search', saved: 'saved', liked: 'liked' }[a] || 'feed' }
  }

  function route(site, path) {
    let parts = path.split(/[?#]/)[0].split('/').filter(Boolean)
    try { parts = parts.map(decodeURIComponent) } catch {}
    const r = (site === 'threads' ? threads : instagram)(parts)
    if (r.owner) r.owner = r.owner.toLowerCase()
    return r
  }

  // open: everything shows. filter: a profile, without other people's posts.
  // single: one post and its comments. block: nothing but the panel (whole: not even the site's menu).
  function decide(site, r, me, granted, owner = r.owner) {
    const mine = !!owner && me.has(owner)
    if (r.type === 'app') return { mode: 'open' }
    if (r.type === 'profile') {
      if (site === 'threads') return { mode: 'filter' }
      if (!mine) return { mode: 'filter' }
      return ['saved', 'tagged', 'reposts'].includes(r.tab) ? { mode: 'block', what: r.tab } : { mode: 'open' }
    }
    if (r.type === 'post') return mine || granted.has(r.key) ? { mode: 'single' } : { mode: 'block', what: r.kind === 'story' ? 'story' : 'post', whole: site === 'instagram' }
    return { mode: 'block', what: r.what, whole: site === 'instagram' && ['explore', 'reels'].includes(r.what) }
  }

  // Other people's posts cannot be clicked where they are hidden, so one that is clicked open was in
  // a message, a notification, your profile or the comments under an allowed post. That one may open.
  function grants(from, fromMode, to, click) {
    if (to.type !== 'post' || !click || click.toFeed) return false
    if (from.kind === 'highlight' && to.kind === 'highlight') return fromMode === 'single'
    if (['reels', 'story', 'highlight'].includes(from.kind)) return false // the viewer moving on to the next one
    return !click.inContent || fromMode === 'open' || fromMode === 'single'
  }

  // The signed-in account's name, from the data the site puts in its own page.
  function findName(data, uid) {
    const ok = (n) => typeof n === 'string' && /^[\w.]{1,30}$/.test(n) ? n.toLowerCase() : null
    const todo = [data]
    while (todo.length) {
      const o = todo.pop()
      if (!o || typeof o !== 'object') continue
      const name = ok(o.viewer?.username) || ok(o.viewer?.user?.username) ||
        (o[0] === 'PolarisViewer' && ok(o[2]?.data?.username)) ||
        (uid && [o.pk, o.id, o.strong_id__, o.pk_id].some((v) => String(v) === uid) && ok(o.username))
      if (name) return name
      for (const v of Object.values(o)) if (v && typeof v === 'object') todo.push(v)
    }
    return null
  }

  return { route, decide, grants, findName, isReserved: (a) => IG_APP.has(a) || IG_FEEDS.has(a) || ['p', 'reel', 'tv', 'stories'].includes(a) }
})()
