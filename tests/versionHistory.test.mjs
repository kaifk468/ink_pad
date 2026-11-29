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
  const huge = all.map((m) => ({ ...m, bytes: 19 * MB })) // 418 MB: far over, newest of every diagram still stays
  const gone = new Set(v.planPrune(huge))
  assert.equal(gone.size, 11)
  for (let i = 0; i < 11; i++) { assert.ok(gone.has(`k${i}-old`)); assert.ok(!gone.has(`k${i}-new`)) }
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
  assert.match(docs, /versions\.opened\(backendRef\.current\.kind, id, \(\) => stringifyDocument\(loaded\)\)/)
  assert.match(docs, /versions\.rekey\(/)
  assert.match(docs, /backendRef\.current\.save\(null, copy, folderId\)/)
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
