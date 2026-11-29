import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const format = await loadModule('documentFormat.ts')
const v = await loadModule('versionHistory.ts')

const rect = (id) => ({ kind: 'rectangle', id, x: 1, y: 2, width: 30, height: 40, strokeColor: '#000', strokeWidth: 2 })
const textOf = (title, n, updatedAt = '2026-01-01T00:00:00.000Z') => format.stringifyDocument({ ...format.createDocument({ title, template: 'lined', background: 'warm', items: Array.from({ length: n }, (_, i) => rect(i + 1)) }, '2026-01-01T00:00:00.000Z'), updatedAt })

const MIN = 60_000
function setup(overrides = {}) {
  const store = overrides.store ?? v.createMemoryVersionStore()
  const clock = { t: Date.parse('2026-11-29T10:00:00.000Z') }
  const queue = []
  let n = 0
  const keeper = v.createVersionKeeper({ store, now: () => clock.t, schedule: (work) => queue.push(work), randomId: () => `r${++n}`, isInputActive: overrides.isInputActive })
  const drain = async () => { while (queue.length) { queue.shift()(); for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise((r) => setImmediate(r)) } }
  return { store, clock, keeper, drain, queue }
}

test('opening a diagram stores one version, and only when it differs from the newest', async () => {
  const { store, keeper, drain, clock } = setup()
  keeper.opened('browser', 'd1', () => textOf('A', 2))
  await drain()
  let list = await keeper.list('browser', 'd1')
  assert.equal(list.length, 1)
  assert.equal(list[0].reason, 'opened')
  assert.equal(list[0].itemCount, 2)
  assert.equal(list[0].pageCount, 1)
  assert.equal(list[0].title, 'A')
  clock.t += MIN
  keeper.opened('browser', 'd1', () => textOf('A', 2, '2026-02-02T00:00:00.000Z')) // only the edit time differs
  await drain()
  assert.equal((await keeper.list('browser', 'd1')).length, 1)
  keeper.opened('browser', 'd1', () => textOf('A', 3))
  await drain()
  list = await keeper.list('browser', 'd1')
  assert.equal(list.length, 2)
  assert.equal(list[0].itemCount, 3)
  assert.equal((await store.get(list[0].id)).text, textOf('A', 3), 'the text is stored exactly')
})

test('new unsaved diagrams (no id) and other storage kinds are kept apart', async () => {
  const { keeper, drain, queue } = setup()
  keeper.opened('browser', null, () => textOf('A', 1))
  keeper.saved('browser', null, () => textOf('A', 1))
  assert.equal(queue.length, 0)
  keeper.opened('drive', 'x', () => textOf('A', 1))
  keeper.opened('device', 'x', () => textOf('A', 2))
  await drain()
  assert.equal((await keeper.list('drive', 'x')).length, 1)
  assert.equal((await keeper.list('device', 'x')).length, 1)
  assert.equal((await keeper.list('browser', 'x')).length, 0)
})

test('autosave versions are throttled to one per ten minutes and need a change', async () => {
  const { keeper, drain, clock } = setup()
  keeper.opened('browser', 'd', () => textOf('A', 1))
  await drain()
  clock.t += 5 * MIN
  keeper.saved('browser', 'd', () => textOf('A', 2))
  await drain()
  assert.equal((await keeper.list('browser', 'd')).length, 1, 'less than ten minutes after the newest')
  clock.t += 6 * MIN
  keeper.saved('browser', 'd', () => textOf('A', 2))
  await drain()
  let list = await keeper.list('browser', 'd')
  assert.equal(list.length, 2)
  assert.equal(list[0].reason, 'autosave')
  clock.t += 11 * MIN
  keeper.saved('browser', 'd', () => textOf('A', 2)) // unchanged
  await drain()
  assert.equal((await keeper.list('browser', 'd')).length, 2)
  keeper.saved('browser', 'd', () => textOf('A', 4))
  await drain()
  list = await keeper.list('browser', 'd')
  assert.equal(list.length, 3)
  assert.equal(list[0].itemCount, 4)
})

test('the snapshot waits for pen input and runs off the save path', async () => {
  let active = true
  const { keeper, drain, queue, store } = setup({ isInputActive: () => active })
  keeper.opened('browser', 'd', () => textOf('A', 1))
  assert.equal(queue.length, 1, 'scheduled, nothing written yet')
  assert.equal((await store.listMeta()).length, 0)
  queue.shift()()
  assert.equal(queue.length, 1, 'rescheduled while the pen is down')
  active = false
  await drain()
  assert.equal((await store.listMeta()).length, 1)
})

const meta = (key, id, savedAt, bytes) => ({ key, id, savedAt, bytes, pageCount: 1, itemCount: 1, title: 't', reason: 'autosave' })

test('pruning keeps at most 30 versions per diagram, oldest first', () => {
  const all = Array.from({ length: 35 }, (_, i) => meta('browser:a', `v${i}`, new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(), 10))
  const removed = new Set(v.planPrune(all))
  assert.equal(removed.size, 5)
  for (let i = 0; i < 5; i++) assert.ok(removed.has(`v${i}`))
})

test('pruning keeps a diagram under 20 MB but never drops its newest version', () => {
  const MB = 1024 * 1024
  const all = [meta('k', 'old', '2026-01-01T00:00:00.000Z', 8 * MB), meta('k', 'mid', '2026-01-02T00:00:00.000Z', 8 * MB), meta('k', 'new', '2026-01-03T00:00:00.000Z', 8 * MB)]
  assert.deepEqual(v.planPrune(all), ['old'])
  assert.deepEqual(v.planPrune([meta('k', 'huge', '2026-01-01T00:00:00.000Z', 30 * MB)]), [], 'a single newest version stays even over the limit')
})

test('the global cap removes other diagrams oldest first and keeps each newest', () => {
  const MB = 1024 * 1024
  const day = (n) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString()
  const all = []
  for (let i = 0; i < 11; i++) all.push(meta(`k${i}`, `k${i}-old`, day(i), 7 * MB), meta(`k${i}`, `k${i}-new`, day(20 + i), 7 * MB)) // 154 MB
  assert.deepEqual(v.planPrune(all), ['k0-old'], 'the oldest non-newest version goes first')
  const exact = all.slice(2) // 140 MB: nothing to do
  assert.deepEqual(v.planPrune(exact), [])
  const huge = all.map((m) => ({ ...m, bytes: 19 * MB })) // 418 MB: far over; the cap is hard, only the open diagram keeps its newest
  const gone = new Set(v.planPrune(huge, undefined, 'k3'))
  const left = huge.filter((m) => !gone.has(m.id))
  assert.ok(left.reduce((sum, m) => sum + m.bytes, 0) <= 150 * MB, 'the total is at or under the cap')
  assert.ok(!gone.has('k3-new'), 'the open diagram keeps its newest version')
  assert.ok(gone.has('k0-new') && gone.has('k0-old'), 'the oldest other diagram goes first')
})

test('hard cap: newest versions of other diagrams go oldest first, the open diagram stays', () => {
  const MB = 1024 * 1024
  const day = (n) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString()
  const all = [meta('open', 'open-1', day(1), 100 * MB), meta('a', 'a-1', day(5), 40 * MB), meta('b', 'b-1', day(6), 40 * MB), meta('c', 'c-1', day(7), 40 * MB)]
  assert.deepEqual(new Set(v.planPrune(all, undefined, 'open')), new Set(['a-1', 'b-1']), 'oldest others first until 140 MB')
  const only = [meta('open', 'o1', day(1), 160 * MB)]
  assert.deepEqual(v.planPrune(only, undefined, 'open'), [], 'the open diagram alone is never dropped')
})

test('a quota error on put prunes to half the cap and does not retry; usage over 80% skips the version', async () => {
  const MB = 1024 * 1024
  const inner = v.createMemoryVersionStore()
  let puts = 0
  let failNext = false
  const store = { ...inner, async put(record) { puts += 1; if (failNext) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e } return inner.put(record) } }
  const clock = { t: Date.parse('2026-11-29T10:00:00.000Z') }
  const queue = []
  const keeper = v.createVersionKeeper({ store, now: () => clock.t, schedule: (w) => queue.push(w), randomId: () => 'x' + puts, totalLimit: 10 * MB, openKey: () => 'browser:open' })
  const drain = async () => { while (queue.length) { queue.shift()(); for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise((r) => setImmediate(r)) } }
  for (const [i, key] of ['a', 'b', 'c'].entries()) await inner.put({ key: `browser:${key}`, id: `id-${key}`, savedAt: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(), bytes: 4 * MB, pageCount: 1, itemCount: 0, title: key, reason: 'opened', text: '{}' })
  failNext = true
  keeper.opened('browser', 'open', () => textOf('A', 1))
  await drain()
  assert.equal(puts, 1, 'no retry')
  const left = await inner.listMeta()
  assert.ok(left.reduce((sum, m) => sum + m.bytes, 0) <= 5 * MB, 'pruned to half the cap')
  // storage estimate
  const k2 = v.createVersionKeeper({ store: inner, now: () => clock.t, schedule: (w) => queue.push(w), estimate: async () => ({ usage: 85, quota: 100 }) })
  k2.opened('browser', 'zz', () => textOf('Z', 1))
  await drain()
  assert.equal((await k2.list('browser', 'zz')).length, 0)
})

test('autosave: not due means getText is never called, and lastTaken follows the newest version', async () => {
  const { keeper, drain, clock, store } = setup()
  keeper.opened('browser', 'd', () => textOf('A', 1))
  await drain()
  clock.t += 3 * MIN
  let calls = 0
  const { keeper: fresh, drain: drain2 } = (() => { const q = []; const k = v.createVersionKeeper({ store, now: () => clock.t, schedule: (w) => q.push(w) }); return { keeper: k, drain: async () => { while (q.length) { q.shift()(); for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise((r) => setImmediate(r)) } } } })()
  fresh.saved('browser', 'd', () => { calls += 1; return textOf('A', 2) })
  await drain2()
  assert.equal(calls, 0, 'not due: no stringify')
  fresh.saved('browser', 'd', () => { calls += 1; return textOf('A', 3) })
  assert.equal(calls, 0, 'lastTaken was set from the newest version, so the next save is cheap')
  clock.t += 10 * MIN
  fresh.saved('browser', 'd', () => textOf('A', 4))
  await drain2()
  assert.equal((await fresh.list('browser', 'd')).length, 2)
})

test('rekeyPrefix moves every version below a renamed device folder; a pending snapshot is written under the new key', async () => {
  const { keeper, drain, queue } = setup()
  keeper.opened('device', 'A/x.inkpad', () => textOf('X', 1))
  keeper.opened('device', 'A/sub/y.inkpad', () => textOf('Y', 1))
  keeper.opened('device', 'AB/z.inkpad', () => textOf('Z', 1))
  await drain()
  keeper.opened('device', 'A/pending.inkpad', () => textOf('P', 1)) // scheduled, not written yet
  await keeper.rekeyPrefix('device', 'A', 'B')
  assert.equal((await keeper.list('device', 'B/x.inkpad')).length, 1)
  assert.equal((await keeper.list('device', 'B/sub/y.inkpad')).length, 1)
  assert.equal((await keeper.list('device', 'A/x.inkpad')).length, 0)
  assert.equal((await keeper.list('device', 'AB/z.inkpad')).length, 1, 'a sibling with the same leading letters is not touched')
  await drain()
  assert.equal((await keeper.list('device', 'B/pending.inkpad')).length, 1)
  assert.equal((await keeper.list('device', 'A/pending.inkpad')).length, 0)
  assert.equal(queue.length, 0)
})

test('a rename right after open writes the pending snapshot under the new id', async () => {
  const { keeper, drain } = setup()
  keeper.opened('device', 'old.inkpad', () => textOf('A', 1))
  await keeper.rekey('device', 'old.inkpad', 'new.inkpad')
  await drain()
  assert.equal((await keeper.list('device', 'new.inkpad')).length, 1)
  assert.equal((await keeper.list('device', 'old.inkpad')).length, 0)
})

test('a write that never finishes does not hold its key forever', async () => {
  const inner = v.createMemoryVersionStore()
  let hang = true
  const store = { ...inner, put: (r) => (hang ? new Promise(() => undefined) : inner.put(r)) }
  const clock = { t: Date.parse('2026-11-29T10:00:00.000Z') }
  const queue = []
  const keeper = v.createVersionKeeper({ store, now: () => clock.t, schedule: (w) => queue.push(w), busyTimeoutMs: 20 })
  keeper.opened('browser', 'd', () => textOf('A', 1))
  queue.shift()()
  await new Promise((r) => setTimeout(r, 60))
  hang = false
  keeper.opened('browser', 'd', () => textOf('A', 2))
  queue.shift()()
  await new Promise((r) => setTimeout(r, 30))
  assert.equal((await keeper.list('browser', 'd')).length, 1)
})

test('the keeper prunes after writing and keeps the cap', async () => {
  const { keeper, drain, clock } = setup()
  for (let i = 0; i < 33; i++) {
    clock.t += 11 * MIN
    keeper.saved('browser', 'd', () => textOf('A', i + 1))
    await drain()
  }
  const list = await keeper.list('browser', 'd')
  assert.equal(list.length, 30)
  assert.equal(list[0].itemCount, 33)
})

test('every store failure is swallowed', async () => {
  const boom = async () => { throw new Error('quota') }
  const store = { put: boom, get: boom, remove: boom, listMeta: boom }
  const { keeper, drain } = setup({ store })
  assert.doesNotThrow(() => { keeper.opened('browser', 'd', () => textOf('A', 1)); keeper.saved('browser', 'd', () => textOf('A', 2)) })
  await drain()
  assert.deepEqual(await keeper.list('browser', 'd'), [])
  assert.equal(await keeper.text('x'), null)
  await keeper.rekey('browser', 'a', 'b')
  // a text builder that throws and a scheduler that throws
  const bad = v.createVersionKeeper({ store: v.createMemoryVersionStore(), now: () => 1, schedule: () => { throw new Error('no timers') } })
  assert.doesNotThrow(() => bad.opened('browser', 'd', () => { throw new Error('x') }))
  const { keeper: k2, drain: d2 } = setup()
  k2.opened('browser', 'd', () => { throw new Error('stringify failed') })
  await d2()
  assert.deepEqual(await k2.list('browser', 'd'), [])
})

test('a device rename moves the versions to the new id', async () => {
  const { keeper, drain } = setup()
  keeper.opened('device', 'old.inkpad', () => textOf('A', 1))
  await drain()
  await keeper.rekey('device', 'old.inkpad', 'new.inkpad')
  assert.equal((await keeper.list('device', 'old.inkpad')).length, 0)
  assert.equal((await keeper.list('device', 'new.inkpad')).length, 1)
})

test('copy title: day, month and local time, shortened to fit', () => {
  const at = new Date(2026, 10, 29, 10, 32).toISOString()
  assert.equal(v.versionStamp(at), '29 Nov 10:32')
  assert.equal(v.versionCopyTitle('Order flow', at), 'Order flow (version 29 Nov 10:32)')
  assert.equal(v.versionCopyTitle('', at), 'Untitled diagram (version 29 Nov 10:32)')
  const long = v.versionCopyTitle('x'.repeat(300), at)
  assert.ok(long.length <= format.MAX_TITLE_LENGTH)
  assert.ok(long.endsWith('(version 29 Nov 10:32)'))
})

test('wiring: save and open paths call the version hooks; menus and palette expose Versions', async () => {
  const docs = await readFile(new URL('../src/app/useDocuments.ts', import.meta.url), 'utf8')
  assert.match(docs, /versions\.saved\(backend\.kind, newId, \(\) => stringifyDocument\(saved\)\)/)
  assert.match(docs, /versions\.opened\(openedBackend\.kind, id, async \(\) => \{[\s\S]*?loadText\(id\)[\s\S]*?stringifyDocument\(loaded\)/)
  assert.match(docs, /versions\.rekeyPrefix\(/)
  assert.match(docs, /versions\.rekey\(/)
  assert.match(docs, /backendRef\.current\.save\(null, copy, await folderOfStored\(/)
  const tablet = await readFile(new URL('../src/app/TopLeftBar.tsx', import.meta.url), 'utf8')
  const desktop = await readFile(new URL('../src/app/DesktopMenuSheet.tsx', import.meta.url), 'utf8')
  assert.match(tablet, /Versions…/)
  assert.match(desktop, /label: 'Versions…'/)
  const app = await readAppSource()
  assert.match(app, /label: 'Versions…'[^\n]*setVersionsOpen\(true\)/)
  assert.match(app, /<VersionsDialog /)
  const dialog = await readFile(new URL('../src/app/VersionsDialog.tsx', import.meta.url), 'utf8')
  assert.match(dialog, /No versions yet on this device\. Versions are kept in this browser only\./)
  assert.match(dialog, /Open as a copy/)
})
