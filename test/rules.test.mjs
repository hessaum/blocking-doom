import test from 'node:test'
import assert from 'node:assert/strict'
import '../extension/rules.js'
const { route, decide, grants, findName } = globalThis.BlockingDoom
const me = new Set(['me.myself']), none = new Set()
const mode = (site, path, granted = none) => decide(site, route(site, path), me, granted).mode

test('Instagram addresses', () => {
  const want = {
    block: ['/', '/explore/', '/explore/tags/cats/', '/explore/people/', '/reels/', '/reels/ABC/', '/reels/audio/12/', '/reel/ABC/', '/p/ABC/', '/other/p/ABC/', '/other/reel/ABC/', '/stories/other/12/', '/stories/highlights/9/', '/popular/', '/me.myself/saved/', '/me.myself/saved/all-posts/', '/me.myself/tagged/', '/me.myself/reposts/', '/your_activity/interactions/likes/'],
    open: ['/direct/inbox/', '/direct/t/123/', '/notifications/', '/accounts/edit/', '/accounts/login/', '/your_activity/', '/archive/stories/', '/me.myself/', '/Me.Myself/', '/me.myself/reels/', '/me.myself/followers/'],
    filter: ['/other/', '/other/reels/', '/other/tagged/', '/someone_new/'],
    single: ['/me.myself/p/ABC/', '/me.myself/reel/ABC/', '/stories/me.myself/12/'],
  }
  for (const [m, paths] of Object.entries(want)) for (const p of paths) assert.equal(mode('instagram', p), m, p)
})
test('Threads addresses', () => {
  const want = {
    block: ['/', '/for_you', '/following', '/search?q=x', '/saved', '/liked', '/custom_feed/1', '/something_new', '/@other/post/ABC'],
    open: ['/activity', '/activity/replies', '/messages', '/messages/t/1', '/settings/privacy', '/insights', '/login'],
    filter: ['/@other', '/@me.myself', '/@me.myself/replies', '/@me.myself/reposts'],
    single: ['/@me.myself/post/ABC', '/@me.myself/post/ABC/media'],
  }
  for (const [m, paths] of Object.entries(want)) for (const p of paths) assert.equal(mode('threads', p), m, p)
})
test('a post opens from a message, a notification or an allowed page, and from nowhere else', () => {
  const r = (p, s = 'instagram') => route(s, p), inside = { inContent: true }, outside = { inContent: false }
  const yes = (a) => assert.equal(grants(...a), true), no = (a) => assert.equal(grants(...a), false)
  yes([r('/direct/t/1/'), 'open', r('/p/A/'), inside])
  yes([r('/direct/t/1/'), 'open', r('/reels/A/'), inside])
  yes([r('/direct/t/1/'), 'open', r('/stories/other/5/'), inside])
  yes([r('/'), 'block', r('/p/A/'), outside]) // the notifications drawer, over the hidden feed
  yes([r('/activity', 'threads'), 'open', r('/@other/post/A', 'threads'), inside])
  yes([r('/@me.myself/post/A', 'threads'), 'single', r('/@other/post/B', 'threads'), inside]) // a reply to me
  no([r('/direct/t/1/'), 'open', r('/p/A/'), null]) // nobody clicked
  no([r('/'), 'block', r('/reels/A/'), { inContent: false, toFeed: true }]) // the Reels button
  no([r('/'), 'block', r('/p/A/'), inside])
  no([r('/other/'), 'filter', r('/stories/other/5/'), inside]) // the ring around someone's picture
  no([r('/reels/A/'), 'single', r('/reels/B/'), outside]) // scrolled on from a reel someone sent
  no([r('/stories/other/5/'), 'single', r('/stories/other/6/'), outside])
  no([r('/stories/me.myself/5/'), 'single', r('/stories/other/6/'), outside])
  no([r('/direct/t/1/'), 'open', r('/explore/'), inside])
})
test('a granted post is that one post', () => {
  assert.equal(mode('instagram', '/p/A/', new Set(['A'])), 'single')
  assert.equal(mode('instagram', '/other/reel/A/', new Set(['A'])), 'single')
  assert.equal(mode('instagram', '/p/B/', new Set(['A'])), 'block')
})
test('finding the signed-in name', () => {
  assert.equal(findName({ a: [{ pk: '1', username: 'stranger' }, { pk: '42', username: 'Me.Myself' }] }, '42'), 'me.myself')
  assert.equal(findName([['PolarisViewer', [], { data: { username: 'me.myself' } }]], null), 'me.myself')
  assert.equal(findName({ viewer: { user: { username: 'me.myself' } } }, null), 'me.myself')
  assert.equal(findName({ viewer: null, x: { pk: '1', username: 'stranger' } }, '42'), null)
})
