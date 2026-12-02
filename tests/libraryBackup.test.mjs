import assert from 'node:assert/strict'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'

const lib = await loadModule('libraryBackup.ts')
const { createDocument, stringifyDocument, parseDocument } = await loadModule('documentFormat.ts')
const { writeZip, openZip } = await loadModule('zipStore.ts')
const { createDeviceBackend } = await loadModule('deviceStore.ts')

const noWait = async () => undefined
const quick = { yield: noWait, sleep: noWait }
const enc = new TextEncoder()

const makeText = (title, updatedAt = '2026-05-01T10:00:00.000Z', extra = {}) =>
  stringifyDocument(createDocument({ title, template: 'blank', background: 'white', items: [], updatedAt, createdAt: '2026-01-01T00:00:00.000Z', ...extra }))

/**
 * In-memory backend. Throws if anything is removed, moved or deleted (backup and restore must never do that).
 * options: failLoad(id), failSaveTimes(title) -> n times, overwriteSameTitle (a backend that replaces a file with the same title).
 */
function fakeBackend(kind = 'browser', options = {}) {
  let counter = 0
  const docs = new Map() // id -> { text, folderId, updatedAt }
  const folders = new Map() // id -> { id, name, parentId }
  const stars = new Set()
  const calls = []
  const failures = new Map()
  const backend = {
    kind,
    docs, folders, stars, calls,
    seed(title, folderId = null, updatedAt = '2026-05-01T10:00:00.000Z', text) {
      const id = `d${++counter}`
      docs.set(id, { text: text ?? makeText(title, updatedAt), folderId, updatedAt, title })
      return id
    },
    seedFolder(name, parentId = null) {
      const id = `f${++counter}`
      folders.set(id, { id, name, parentId, createdAt: '2026-01-01T00:00:00.000Z' })
      return id
    },
    failSave(title, times) { failures.set(title, times) },
    async list() {
      return {
        documents: [...docs].map(([id, d]) => ({ id, title: d.title, updatedAt: d.updatedAt, itemCount: 0, folderId: d.folderId, ...(stars.has(id) && options.driveStars ? { starred: true } : {}) })),
        folders: [...folders.values()],
      }
    },
    async load(id) {
      if (options.failLoad?.(id)) throw new Error('boom')
      const d = docs.get(id)
      if (!d) return null
      const parsed = parseDocument(d.text)
      if (!parsed.ok) throw new Error(parsed.error)
      return parsed.document
    },
    async save(id, document, folderId) {
      calls.push(['save', id, document.title])
      const left = failures.get(document.title)
      if (left) { failures.set(document.title, left - 1); throw new Error('network down') }
      if (id) {
        const d = docs.get(id)
        docs.set(id, { ...d, text: stringifyDocument(document), updatedAt: document.updatedAt, title: document.title })
        return id
      }
      if (options.overwriteSameTitle) {
        for (const [existingId, d] of docs) if (d.folderId === folderId && d.title.toLowerCase() === document.title.toLowerCase()) { docs.set(existingId, { ...d, text: stringifyDocument(document) }); return existingId }
      }
      const created = `d${++counter}`
      docs.set(created, { text: stringifyDocument(document), folderId, updatedAt: document.updatedAt, title: document.title })
      return created
    },
    async remove() { throw new Error('remove must never be called') },
    async move() { throw new Error('move must never be called') },
    async deleteFolder() { throw new Error('deleteFolder must never be called') },
    async renameFolder() { throw new Error('renameFolder must never be called') },
    async createFolder(name, parentId, reuse) {
      const existing = [...folders.values()].find((f) => (f.parentId ?? null) === parentId && f.name.toLowerCase() === name.toLowerCase())
      if (existing && reuse) return existing.id
      return backend.seedFolder(name, parentId)
    },
  }
  if (options.loadText !== false) backend.loadText = async (id) => { if (options.failLoad?.(id)) throw new Error('boom'); return docs.get(id)?.text ?? null }
  if (options.setStarred) backend.setStarred = async (id, value) => { calls.push(['star', id, value]); if (value) stars.add(id); else stars.delete(id) }
  return backend
}

function sampleLibrary(options) {
  const b = fakeBackend('browser', options)
  const lld = b.seedFolder('LLD')
  const pay = b.seedFolder('Payments', lld)
  const hld = b.seedFolder('HLD')
  b.seedFolder('Empty folder')
  b.ids = {
    top: b.seed('Scratch'),
    a: b.seed('Order flow', lld, '2026-06-01T10:00:00.000Z'),
    b: b.seed('Refunds', pay, '2026-06-02T10:00:00.000Z'),
    c: b.seed('Cache layer', hld, '2026-06-03T10:00:00.000Z'),
    d: b.seed('Cache/layer: v2?', hld, '2026-06-04T10:00:00.000Z'),
  }
  return b
}

const library = async (backend) => {
  const { documents, folders } = await backend.list()
  const paths = lib.folderPaths(folders)
  return documents.map((d) => `${(paths.get(d.folderId) ?? []).join('/')}|${d.title}`).sort()
}
const read = async (bytes) => { const r = await lib.readBackup(bytes); assert.equal(r.ok, true, r.error); return r.backup }

test('backup file name and last-backup text', () => {
  assert.equal(lib.backupFileName(new Date(2026, 10, 28)), 'InkPad-backup-2026-11-28.inkpadbackup')
  const now = new Date('2026-11-28T12:00:00Z')
  assert.equal(lib.lastBackupText(null, now), 'Never backed up')
  assert.equal(lib.lastBackupText(new Date('2026-11-16T12:00:00Z'), now), 'Last backup 12 days ago')
  assert.equal(lib.lastBackupText(new Date('2026-11-27T12:00:00Z'), now), 'Last backup yesterday')
  assert.equal(lib.lastBackupText(new Date('2026-11-28T08:00:00Z'), now), 'Last backup today')
  const store = new Map()
  const fake = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  lib.writeLastBackup(fake, 'drive', new Date('2026-11-16T12:00:00Z'))
  assert.equal(lib.readLastBackup(fake, 'drive').toISOString(), '2026-11-16T12:00:00.000Z')
  assert.equal(lib.readLastBackup(fake, 'browser'), null)
  assert.equal(lib.readLastBackup({ getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }, 'drive'), null)
  assert.doesNotThrow(() => lib.writeLastBackup({ getItem() { return null }, setItem() { throw new Error('blocked') } }, 'drive', new Date()))
})

test('round trip: nested folders, several diagrams, nothing changed in the source', async () => {
  const source = sampleLibrary()
  const before = JSON.stringify([...source.docs])
  const { bytes, report } = await lib.createBackup(source, { ...quick, now: new Date('2026-11-28T10:00:00Z') })
  assert.equal(JSON.stringify([...source.docs]), before)
  assert.equal(report.diagrams, 5)
  assert.equal(report.folders, 4)
  assert.equal(report.failed.length, 0)
  assert.equal(report.verified, true)
  const zip = openZip(bytes)
  const manifest = JSON.parse(await zip.readText('manifest.json'))
  assert.equal(manifest.format, 'inkpad-backup')
  assert.equal(manifest.version, 1)
  assert.equal(manifest.counts.diagrams, 5)
  assert.ok(zip.has('diagrams/LLD/Payments/Refunds.inkpad'))
  assert.ok(zip.has('diagrams/Scratch.inkpad'))
  assert.ok(zip.has('diagrams/HLD/Cache-layer- v2-.inkpad'))
  assert.equal(await zip.readText('diagrams/LLD/Order flow.inkpad'), source.docs.get(source.ids.a).text)

  const target = fakeBackend('browser')
  const backup = await read(bytes)
  const result = await lib.restoreBackup(backup, target, quick)
  assert.equal(result.created, 5)
  assert.equal(result.failed.length, 0)
  assert.deepEqual(await library(target), await library(source))
  assert.ok([...target.folders.values()].some((f) => f.name === 'Empty folder'))
})

test('same names are de-duplicated in the zip and both diagrams come back', async () => {
  const source = fakeBackend()
  source.seed('Same')
  source.seed('same')
  source.seed('Same')
  const { bytes } = await lib.createBackup(source, quick)
  const names = openZip(bytes).entries.map((e) => e.name).filter((n) => n.startsWith('diagrams/')).sort()
  assert.deepEqual(names, ['diagrams/Same (3).inkpad', 'diagrams/Same.inkpad', 'diagrams/same (2).inkpad'])
  const backup = await read(bytes)
  const target = fakeBackend()
  const first = await lib.restoreBackup(backup, target, quick)
  assert.equal(first.created, 3, 'distinct diagrams with equal titles are not dropped')
  const second = await lib.restoreBackup(backup, target, quick)
  assert.equal(second.created, 0)
  assert.equal(target.docs.size, 3)
})

test('a newer-version diagram is kept raw in the backup and refused on restore', async () => {
  const source = fakeBackend()
  source.seed('Fine')
  const future = JSON.stringify({ format: 'inkpad-document', version: 9, title: 'Future', items: [], secret: 'keep me' })
  source.seed('Future', null, '2026-05-02T10:00:00.000Z', future)
  const { bytes, report } = await lib.createBackup(source, quick)
  assert.equal(report.diagrams, 2)
  assert.equal(report.failed.length, 0)
  assert.equal(report.keptAsIs.length, 1)
  assert.equal(report.keptAsIs[0].title, 'Future')
  assert.equal(await openZip(bytes).readText('diagrams/Future.inkpad'), future)
  const backup = await read(bytes)
  const plan = await lib.planRestore(backup, fakeBackend())
  assert.equal(plan.refused.length, 1)
  assert.equal(plan.refused[0].reason, 'Saved by a newer InkPad — update InkPad to restore it; it stays in the backup.')
  assert.equal(plan.diagrams, 1)
  const target = fakeBackend()
  const result = await lib.restoreBackup(backup, target, quick)
  assert.equal(result.created, 1)
  assert.equal(result.refused.length, 1)
  assert.equal(target.docs.size, 1)
})

test('a lossy parse (damaged items, unknown fields) is kept raw and never saved on restore', async () => {
  const lossy = JSON.stringify({ format: 'inkpad-document', version: 1, title: 'Odd', createdAt: 'x', updatedAt: 'y', page: { template: 'blank', background: 'white' }, items: [], extraFutureField: { a: 1 } })
  const source = fakeBackend()
  source.seed('Odd', null, '2026-05-02T10:00:00.000Z', lossy)
  const { bytes, report } = await lib.createBackup(source, quick)
  assert.equal(report.keptAsIs.length, 1)
  assert.equal(await openZip(bytes).readText('diagrams/Odd.inkpad'), lossy)
  const target = fakeBackend()
  const result = await lib.restoreBackup(await read(bytes), target, quick)
  assert.equal(result.refused.length, 1)
  assert.equal(target.docs.size, 0)
})

test('without loadText a lossy load is reported failed, never rewritten', async () => {
  const lossy = JSON.stringify({ format: 'inkpad-document', version: 1, title: 'Odd', createdAt: 'x', updatedAt: 'y', page: { template: 'blank', background: 'white' }, items: [], extraFutureField: { a: 1 } })
  const source = fakeBackend('browser', { loadText: false })
  source.seed('Odd', null, undefined, lossy)
  source.seed('Fine')
  const { report } = await lib.createBackup(source, quick)
  assert.equal(report.diagrams, 1)
  assert.equal(report.failed.length, 1)
  assert.equal(report.failed[0].title, 'Odd')
})

test('one failing load does not abort the backup and is listed', async () => {
  const source = sampleLibrary({ failLoad: (id) => id === 'd8' })
  const failing = [...source.docs].find(([id]) => id === 'd8')
  assert.ok(failing)
  const progress = []
  const { bytes, report } = await lib.createBackup(source, { ...quick, readRetries: 1, onProgress: (n, N) => progress.push([n, N]) })
  assert.equal(report.diagrams, 4)
  assert.equal(report.failed.length, 1)
  assert.equal(report.failed[0].title, failing[1].title)
  assert.match(report.failed[0].reason, /boom/)
  assert.deepEqual(progress[0], [0, 5])
  assert.deepEqual(progress.at(-1), [5, 5])
  const backup = await read(bytes)
  assert.equal(backup.diagrams.length, 4)
  assert.equal(backup.failedAtBackup.length, 1)
})

test('the backup yields to the event loop between diagrams', async () => {
  const source = sampleLibrary()
  let yields = 0
  await lib.createBackup(source, { yield: async () => { yields += 1 }, sleep: noWait })
  assert.equal(yields, 5)
  yields = 0
  await lib.createBackup(source, { yield: async () => { yields += 1 }, sleep: noWait, yieldEvery: 2 })
  assert.equal(yields, 2)
})

test('a transient read failure is retried', async () => {
  const source = fakeBackend()
  const id = source.seed('Flaky')
  let attempts = 0
  source.loadText = async () => { attempts += 1; if (attempts < 3) throw new Error('503'); return source.docs.get(id).text }
  const { report } = await lib.createBackup(source, quick)
  assert.equal(report.diagrams, 1)
  assert.equal(attempts, 3)
})

test('a corrupt entry is reported but the rest of the backup is usable', async () => {
  const source = sampleLibrary()
  const { bytes } = await lib.createBackup(source, quick)
  // flip one byte inside "Refunds.inkpad": CRC mismatch
  const zip = openZip(bytes)
  const entry = zip.entries.find((e) => e.name.endsWith('Refunds.inkpad'))
  const damaged = new Uint8Array(bytes)
  damaged[entry.offset + 30 + enc.encode(entry.name).length + 5] ^= 0xff
  const result = await lib.readBackup(damaged)
  assert.equal(result.ok, true)
  assert.equal(result.backup.diagrams.length, 4)
  assert.equal(result.backup.damaged.length, 1)
  assert.equal(result.backup.damaged[0].title, 'Refunds')
  // a manifest entry whose file is missing
  const files = [{ name: 'manifest.json', data: enc.encode(JSON.stringify({ format: 'inkpad-backup', version: 1, createdAt: 'x', diagrams: [{ file: 'diagrams/Gone.inkpad', path: [], title: 'Gone', updatedAt: '' }] })) }]
  const missing = await lib.readBackup(writeZip(files))
  assert.equal(missing.ok, true)
  assert.equal(missing.backup.damaged.length, 1)
  const target = fakeBackend()
  const restored = await lib.restoreBackup(result.backup, target, quick)
  assert.equal(restored.created, 4)
  assert.equal(restored.damaged.length, 1)
})

test('readBackup gives clear errors', async () => {
  assert.match((await lib.readBackup(enc.encode('not a zip at all, really not'))).error, /not an InkPad backup/)
  assert.match((await lib.readBackup(writeZip([{ name: 'a.txt', data: enc.encode('x') }]))).error, /no manifest/)
  const wrong = writeZip([{ name: 'manifest.json', data: enc.encode(JSON.stringify({ format: 'something', version: 1, diagrams: [] })) }])
  assert.match((await lib.readBackup(wrong)).error, /not an InkPad backup/)
  const newer = writeZip([{ name: 'manifest.json', data: enc.encode(JSON.stringify({ format: 'inkpad-backup', version: 2, diagrams: [] })) }])
  assert.match((await lib.readBackup(newer)).error, /newer InkPad/)
  const broken = writeZip([{ name: 'manifest.json', data: enc.encode('{nope') }])
  assert.match((await lib.readBackup(broken)).error, /damaged/)
  const truncated = (await lib.createBackup(sampleLibrary(), quick)).bytes
  assert.equal((await lib.readBackup(truncated.subarray(0, truncated.length - 30))).ok, false)
})

test('unknown manifest keys are ignored; traversal in an entry path is a damaged entry', async () => {
  const text = makeText('Kept')
  const manifest = {
    format: 'inkpad-backup', version: 1, createdAt: '2026-11-28T00:00:00Z', app: 'InkPad', futureThing: { x: 1 },
    diagrams: [
      { file: 'diagrams/Kept.inkpad', path: [], title: 'Kept', updatedAt: '2026-05-01T10:00:00.000Z', mood: 'happy' },
      { file: '../escape.inkpad', path: [], title: 'Escape', updatedAt: '' },
    ],
  }
  const bytes = writeZip([{ name: 'manifest.json', data: enc.encode(JSON.stringify(manifest)) }, { name: 'diagrams/Kept.inkpad', data: enc.encode(text) }])
  const backup = await read(bytes)
  assert.equal(backup.diagrams.length, 1)
  assert.equal(backup.damaged.length, 1)
})

test('skip leaves existing diagrams alone; running twice adds nothing', async () => {
  const source = sampleLibrary()
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend()
  const existing = target.seed('Scratch', null, '2026-01-01T00:00:00.000Z', makeText('Scratch changed locally', '2026-01-01T00:00:00.000Z'))
  const textBefore = target.docs.get(existing).text
  const plan = await lib.planRestore(backup, target)
  assert.equal(plan.existing, 1)
  assert.equal(plan.toAdd, 4)
  assert.equal(plan.foldersToCreate, 4)
  const first = await lib.restoreBackup(backup, target, { ...quick, conflict: 'skip' })
  assert.equal(first.created, 4)
  assert.equal(first.skipped, 1)
  assert.equal(target.docs.get(existing).text, textBefore)
  const count = target.docs.size
  const second = await lib.restoreBackup(backup, target, { ...quick, conflict: 'skip' })
  assert.equal(second.created, 0)
  assert.equal(second.skipped, 5)
  assert.equal(target.docs.size, count)
})

test('keep-both adds one "(restored)" copy; running twice adds nothing more', async () => {
  const source = fakeBackend()
  const folder = source.seedFolder('Notes')
  source.seed('Plan', folder)
  source.seed('Other', folder)
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend()
  const targetFolder = target.seedFolder('notes')
  target.seed('plan', targetFolder, '2026-01-01T00:00:00.000Z')
  const first = await lib.restoreBackup(backup, target, { ...quick, conflict: 'keep-both' })
  assert.equal(first.created, 2) // Other + "Plan (restored)"
  const titles = [...target.docs.values()].map((d) => d.title).sort()
  assert.deepEqual(titles, ['Other', 'Plan (restored)', 'plan'])
  assert.equal(target.folders.size, 1, 'folder reused case-insensitively')
  const second = await lib.restoreBackup(backup, target, { ...quick, conflict: 'keep-both' })
  assert.equal(second.created, 0)
  assert.equal(target.docs.size, 3)
})

test('overwrite-newer replaces only when the backup is strictly newer', async () => {
  const source = fakeBackend()
  source.seed('Newer in backup', null, '2026-07-01T10:00:00.000Z', makeText('Newer in backup', '2026-07-01T10:00:00.000Z', { items: [] }))
  source.seed('Same time', null, '2026-07-01T10:00:00.000Z')
  source.seed('Older in backup', null, '2026-03-01T10:00:00.000Z')
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend()
  const oldId = target.seed('Newer in backup', null, '2026-02-01T10:00:00.000Z')
  const sameId = target.seed('Same time', null, '2026-07-01T10:00:00.000Z')
  const newerId = target.seed('Older in backup', null, '2026-09-01T10:00:00.000Z')
  const sameText = target.docs.get(sameId).text
  const newerText = target.docs.get(newerId).text
  const result = await lib.restoreBackup(backup, target, { ...quick, conflict: 'overwrite-newer' })
  assert.equal(result.overwritten, 1)
  assert.equal(result.skipped, 2)
  assert.equal(result.created, 0)
  assert.equal(target.docs.get(sameId).text, sameText)
  assert.equal(target.docs.get(newerId).text, newerText, 'a newer target is never overwritten')
  assert.equal(parseDocument(target.docs.get(oldId).text).document.updatedAt, '2026-07-01T10:00:00.000Z')
  assert.equal(target.docs.size, 4, 'the replaced version is kept as a "(before restore)" copy')
  assert.equal(result.safetyCopies, 1)
  const again = await lib.restoreBackup(backup, target, { ...quick, conflict: 'overwrite-newer' })
  assert.equal(again.overwritten, 0)
})

test('overwrite-newer does nothing when titles are ambiguous (duplicates)', async () => {
  const source = fakeBackend()
  source.seed('Dup', null, '2026-07-01T10:00:00.000Z')
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend()
  target.seed('Dup', null, '2026-01-01T10:00:00.000Z')
  target.seed('Dup', null, '2026-01-02T10:00:00.000Z')
  const result = await lib.restoreBackup(backup, target, { ...quick, conflict: 'overwrite-newer' })
  assert.equal(result.overwritten, 0)
  assert.equal(result.skipped, 1)
})

test('nothing is ever removed, moved or deleted (the fake throws if it is)', async () => {
  const source = sampleLibrary({ setStarred: true })
  const target = fakeBackend('drive', { setStarred: true })
  for (const conflict of ['skip', 'keep-both', 'overwrite-newer']) {
    const backup = await read((await lib.createBackup(source, quick)).bytes)
    const result = await lib.restoreBackup(backup, target, { ...quick, conflict })
    assert.equal(result.failed.length, 0, conflict)
  }
  const calls = target.calls.map((c) => c[0])
  assert.ok(!calls.includes('remove'))
})

test('a failing save is retried with back-off, then succeeds', async () => {
  const source = fakeBackend()
  source.seed('Flaky')
  source.seed('Fine')
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend()
  target.failSave('Flaky', 2)
  const waits = []
  const result = await lib.restoreBackup(backup, target, { yield: noWait, random: () => 1, sleep: async (ms) => { waits.push(ms) } })
  assert.equal(result.created, 2)
  assert.equal(result.failed.length, 0)
  assert.deepEqual(waits, [400, 800])
})

test('a save that keeps failing is listed and the rest still restores', async () => {
  const source = fakeBackend()
  source.seed('Broken')
  source.seed('Fine')
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend()
  target.failSave('Broken', 99)
  const result = await lib.restoreBackup(backup, target, quick)
  assert.equal(result.created, 1)
  assert.equal(result.failed.length, 1)
  assert.equal(result.failed[0].title, 'Broken')
  assert.match(result.failed[0].reason, /network down/)
  assert.equal(target.calls.filter((c) => c[0] === 'save' && c[2] === 'Broken').length, 4)
})

test('a create that failed after it landed is not repeated', async () => {
  const source = fakeBackend()
  source.seed('Landed')
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend()
  const realSave = target.save
  let first = true
  target.save = async (id, doc, folder) => {
    const result = await realSave(id, doc, folder)
    if (first) { first = false; throw new Error('reply lost') }
    return result
  }
  const result = await lib.restoreBackup(backup, target, quick)
  assert.equal(target.docs.size, 1, 'no duplicate')
  assert.equal(result.created, 1)
  assert.equal(result.failed.length, 0)
})

test('a folder that cannot be created fails its diagrams, not the rest', async () => {
  const source = fakeBackend()
  const f = source.seedFolder('Locked')
  source.seed('Inside', f)
  source.seed('Outside')
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend()
  const real = target.createFolder
  target.createFolder = async (name, parent, reuse) => { if (name === 'Locked') throw new Error('no permission'); return real(name, parent, reuse) }
  const result = await lib.restoreBackup(backup, target, { ...quick, retries: 0 })
  assert.equal(result.created, 1)
  assert.equal(result.failed.length, 1)
  assert.equal(result.failed[0].title, 'Inside')
  assert.match(result.failed[0].reason, /Locked/)
})

test('stars round trip: Drive-like target keeps them itself, others return ids', async () => {
  const source = fakeBackend()
  const a = source.seed('Starred')
  source.seed('Plain')
  const backup = await read((await lib.createBackup(source, { ...quick, starredIds: [a] })).bytes)
  assert.equal(backup.diagrams.find((d) => d.title === 'Starred').starred, true)
  assert.equal(backup.diagrams.find((d) => d.title === 'Plain').starred, false)

  const browser = fakeBackend('browser')
  const local = await lib.restoreBackup(backup, browser, quick)
  assert.equal(local.starredIds.length, 1)
  assert.equal(browser.docs.get(local.starredIds[0]).title, 'Starred')

  const drive = fakeBackend('drive', { setStarred: true })
  const remote = await lib.restoreBackup(backup, drive, quick)
  assert.equal(remote.starredIds.length, 0)
  assert.equal(drive.stars.size, 1)
  assert.equal(drive.docs.get([...drive.stars][0]).title, 'Starred')

  // stars from a Drive listing are written into the backup
  const driveSource = fakeBackend('drive', { setStarred: true, driveStars: true })
  const id = driveSource.seed('From Drive')
  driveSource.stars.add(id)
  const again = await read((await lib.createBackup(driveSource, quick)).bytes)
  assert.equal(again.diagrams[0].starred, true)
})

test('a target that overwrites same-title saves is never asked to for an existing diagram', async () => {
  const source = fakeBackend()
  source.seed('Report')
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend('browser', { overwriteSameTitle: true })
  const id = target.seed('Report', null, '2026-01-01T00:00:00.000Z')
  const textBefore = target.docs.get(id).text
  await lib.restoreBackup(backup, target, { ...quick, conflict: 'skip' })
  assert.equal(target.docs.get(id).text, textBefore)
  await lib.restoreBackup(backup, target, { ...quick, conflict: 'keep-both' })
  assert.equal(target.docs.get(id).text, textBefore)
  assert.equal(target.docs.size, 2)
})

// --- the real device-folder backend on an in-memory directory -------------------------------------------------------------

function memoryDir(name = 'root') {
  const entries = new Map()
  const dir = {
    kind: 'directory', name, store: entries,
    async getDirectoryHandle(n, o) {
      const found = entries.get(n)
      if (found) { if (found.kind !== 'directory') throw Object.assign(new Error('type'), { name: 'TypeMismatchError' }); return found }
      if (!o?.create) throw Object.assign(new Error('missing'), { name: 'NotFoundError' })
      const created = memoryDir(n); entries.set(n, created); return created
    },
    async getFileHandle(n, o) {
      const found = entries.get(n)
      if (found) return found
      if (!o?.create) throw Object.assign(new Error('missing'), { name: 'NotFoundError' })
      const file = { kind: 'file', name: n, content: '', modified: Date.now(), async getFile() { return new File([this.content], n, { lastModified: this.modified }) }, async createWritable() { const self = this; return { async write(d) { self.content = typeof d === 'string' ? d : await d.text(); self.modified = Date.now() }, async close() {} } } }
      entries.set(n, file); return file
    },
    async removeEntry(n) { entries.delete(n) },
    async *entries() { for (const e of [...entries]) yield e },
  }
  return dir
}

test('device folder: save(null) with an existing title never overwrites; restore gets a unique file', async () => {
  const root = memoryDir()
  const device = createDeviceBackend(root)
  const existingId = await device.save(null, parseDocument(makeText('Plan')).document, null)
  const handle = await root.getFileHandle(existingId)
  const original = handle.content
  const second = await device.save(null, parseDocument(makeText('Plan', '2026-08-01T00:00:00.000Z')).document, null)
  assert.notEqual(second, existingId)
  assert.equal(handle.content, original)

  // a file this version cannot list (unparseable) with the wanted name is not overwritten either
  const hidden = await root.getFileHandle('Hidden.inkpad', { create: true })
  hidden.content = '{"future":true}'
  const source = fakeBackend()
  source.seed('Hidden')
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const result = await lib.restoreBackup(backup, device, quick)
  assert.equal(result.created, 1)
  assert.equal(hidden.content, '{"future":true}')
  assert.ok(root.store.has('Hidden (2).inkpad'))

  // loadText returns the file text as stored
  assert.equal(await device.loadText(existingId), original)
  assert.equal(await device.loadText('nope.inkpad'), null)
})

test('backup folder writer: tree, manifest last, read back and restore', async () => {
  const source = sampleLibrary()
  const written = new Map()
  const dirs = []
  const writer = {
    async makeDir(path) { dirs.push(path) },
    async writeFile(path, text) { written.set(path, text) },
    async readText(path) { return written.get(path) ?? null },
  }
  const report = await lib.backupToFolder(source, writer, quick)
  assert.equal(report.verified, true)
  assert.equal(report.diagrams, 5)
  assert.equal([...written.keys()].at(-1), 'manifest.json')
  assert.ok(dirs.includes('diagrams') && dirs.includes('diagrams/LLD/Payments'))
  assert.ok(dirs.indexOf('diagrams/LLD') < dirs.indexOf('diagrams/LLD/Payments'))
  const result = await lib.readBackupFolder({ async readText(path) { return written.get(path) ?? null } })
  assert.equal(result.ok, true)
  const target = fakeBackend()
  const restored = await lib.restoreBackup(result.backup, target, quick)
  assert.equal(restored.created, 5)
  assert.deepEqual(await library(target), await library(source))
  assert.match((await lib.readBackupFolder({ async readText() { return null } })).error, /no manifest\.json/)
  // a write that does not read back is an error, not a success
  await assert.rejects(() => lib.backupToFolder(source, { ...writer, async readText() { return 'other' } }, quick), /read back/)
  assert.equal(lib.uniqueBackupFolderName(new Date(2026, 10, 28), new Set(['InkPad-backup-2026-11-28'])), 'InkPad-backup-2026-11-28 (2)')
})

test('cancelling a backup writes nothing and a restore stops cleanly', async () => {
  const source = sampleLibrary()
  await assert.rejects(() => lib.createBackup(source, { ...quick, isCancelled: () => true }), /cancelled/)
  const backup = await read((await lib.createBackup(source, quick)).bytes)
  const target = fakeBackend()
  const result = await lib.restoreBackup(backup, target, { ...quick, isCancelled: () => true })
  assert.equal(result.cancelled, true)
  assert.equal(target.docs.size, 0)
})

// --- data-safety review fixes ---------------------------------------------------------------------------------------------

const backupOf = async (source) => read((await lib.createBackup(source, quick)).bytes)

test('overwrite-newer compares the documents own updatedAt, never the listing times', async () => {
  const source = fakeBackend()
  source.seed('Disagree A', null, '2026-01-01T00:00:00.000Z', makeText('Disagree A', '2026-07-01T10:00:00.000Z'))
  source.seed('Disagree B', null, '2026-12-01T00:00:00.000Z', makeText('Disagree B', '2026-02-01T10:00:00.000Z'))
  const backup = await backupOf(source)
  const target = fakeBackend()
  // A: the listing says the target is NEWER (a device file time) but the document itself is older -> overwrite (after a copy)
  const a = target.seed('Disagree A', null, '2026-12-31T00:00:00.000Z', makeText('Disagree A', '2026-03-01T10:00:00.000Z', { createdAt: '2025-01-01T00:00:00.000Z' }))
  // B: the listing says the target is older but the document itself is newer -> untouched
  const b = target.seed('Disagree B', null, '2026-01-01T00:00:00.000Z', makeText('Disagree B', '2026-09-01T10:00:00.000Z', { createdAt: '2025-01-01T00:00:00.000Z' }))
  const oldA = target.docs.get(a).text
  const textB = target.docs.get(b).text
  const result = await lib.restoreBackup(backup, target, { ...quick, conflict: 'overwrite-newer' })
  assert.equal(result.overwritten, 1)
  assert.equal(target.docs.get(b).text, textB)
  assert.equal(parseDocument(target.docs.get(a).text).document.updatedAt, '2026-07-01T10:00:00.000Z')
  const copy = [...target.docs.values()].find((d) => d.title === 'Disagree A (before restore)')
  assert.ok(copy, 'the replaced version is saved as a copy first')
  assert.equal(parseDocument(copy.text).document.updatedAt, parseDocument(oldA).document.updatedAt)
  assert.deepEqual(target.calls.filter((c) => c[0] === 'save').map((c) => c[2]), ['Disagree A (before restore)', 'Disagree A'], 'the copy is written before the overwrite')
  const again = await lib.restoreBackup(backup, target, { ...quick, conflict: 'overwrite-newer' })
  assert.equal(again.overwritten, 0)
  assert.equal(target.docs.size, 3)
})

test('overwrite-newer skips a diagram with changes still waiting to upload', async () => {
  const source = fakeBackend()
  source.seed('Pending', null, '2026-07-01T10:00:00.000Z')
  const backup = await backupOf(source)
  const target = fakeBackend('drive')
  const id = target.seed('Pending', null, '2026-01-01T00:00:00.000Z', makeText('Pending', '2026-01-01T10:00:00.000Z'))
  target.hasPendingChanges = async (x) => x === id
  const before = target.docs.get(id).text
  const result = await lib.restoreBackup(backup, target, { ...quick, conflict: 'overwrite-newer' })
  assert.equal(result.overwritten, 0)
  assert.equal(result.skipped, 1)
  assert.match(result.notes[0].reason, /not reached Google Drive/)
  assert.equal(target.docs.get(id).text, before)
  assert.equal(target.docs.size, 1)
})

test('overwrite-newer does not overwrite when the safety copy cannot be saved', async () => {
  const source = fakeBackend()
  source.seed('Guarded', null, '2026-07-01T10:00:00.000Z')
  const backup = await backupOf(source)
  const target = fakeBackend()
  const id = target.seed('Guarded', null, '2026-01-01T00:00:00.000Z', makeText('Guarded', '2026-01-01T10:00:00.000Z'))
  target.failSave('Guarded (before restore)', 99)
  const before = target.docs.get(id).text
  const result = await lib.restoreBackup(backup, target, { ...quick, conflict: 'overwrite-newer' })
  assert.equal(result.overwritten, 0)
  assert.equal(result.skipped, 1)
  assert.match(result.notes[0].reason, /copy of the current version could not be saved/)
  assert.equal(target.docs.get(id).text, before)
  assert.ok(!target.calls.some((c) => c[0] === 'save' && c[1] === id), 'the target diagram was never written')
})

test('overwrite-newer never touches the open diagram', async () => {
  const source = fakeBackend()
  source.seed('Open one', null, '2026-07-01T10:00:00.000Z')
  const backup = await backupOf(source)
  const target = fakeBackend()
  const id = target.seed('Open one', null, '2026-01-01T00:00:00.000Z', makeText('Open one', '2026-01-01T10:00:00.000Z'))
  const result = await lib.restoreBackup(backup, target, { ...quick, conflict: 'overwrite-newer', protectedIds: [id] })
  assert.equal(result.overwritten, 0)
  assert.equal(result.notes[0].reason, 'Open now — close it and restore again')
  assert.equal(target.docs.size, 1)
})

test('device backup includes unparseable, newer-version and very deep files; the Library list ignores them', async () => {
  const root = memoryDir()
  const device = createDeviceBackend(root)
  await device.save(null, parseDocument(makeText('Fine')).document, null)
  const broken = await root.getFileHandle('Broken.inkpad', { create: true })
  broken.content = '{ not json'
  const future = JSON.stringify({ format: 'inkpad-document', version: 99, title: 'Future', items: [], secret: 'keep me' })
  const newer = await root.getFileHandle('Future.inkpad', { create: true })
  newer.content = future
  let dir = root
  for (let i = 0; i < 12; i += 1) dir = await dir.getDirectoryHandle(`d${i}`, { create: true })
  const deep = await dir.getFileHandle('Deep.inkpad', { create: true })
  deep.content = makeText('Deep')
  const library = await device.list()
  assert.deepEqual(library.documents.map((d) => d.title), ['Fine'])
  const { bytes, report } = await lib.createBackup(device, quick)
  assert.equal(report.failed.length, 0)
  assert.equal(report.diagrams, 4)
  assert.deepEqual(report.keptAsIs.map((k) => k.title).sort(), ['Broken', 'Future'])
  const zip = openZip(bytes)
  assert.equal(await zip.readText('diagrams/Broken.inkpad'), '{ not json')
  assert.equal(await zip.readText('diagrams/Future.inkpad'), future)
  assert.ok(zip.entries.some((e) => e.name.endsWith('/Deep.inkpad')), 'the depth limit does not apply to a backup')
})

test('device backup lists a file it could not read as failed', async () => {
  const root = memoryDir()
  const device = createDeviceBackend(root)
  await device.save(null, parseDocument(makeText('Fine')).document, null)
  const locked = await root.getFileHandle('Locked.inkpad', { create: true })
  locked.getFile = async () => { throw new Error('permission denied') }
  const { report } = await lib.createBackup(device, quick)
  assert.equal(report.diagrams, 1)
  assert.equal(report.failed.length, 1)
  assert.equal(report.failed[0].title, 'Locked')
  assert.match(report.failed[0].reason, /permission denied/)
})

test('device restore is idempotent with " (n)" file names (same-title diagrams, hidden same-name file)', async () => {
  const source = fakeBackend()
  source.seed('Plan', null, '2026-05-01T10:00:00.000Z', makeText('Plan', '2026-05-01T10:00:00.000Z', { createdAt: '2026-01-01T00:00:00.000Z' }))
  source.seed('Plan', null, '2026-05-02T10:00:00.000Z', makeText('Plan', '2026-05-02T10:00:00.000Z', { createdAt: '2026-01-02T00:00:00.000Z' }))
  source.seed('Hidden')
  const backup = await backupOf(source)
  const root = memoryDir()
  const hidden = await root.getFileHandle('Hidden.inkpad', { create: true })
  hidden.content = '{"future":true}'
  const device = createDeviceBackend(root)
  const first = await lib.restoreBackup(backup, device, quick)
  assert.equal(first.created, 3)
  assert.ok(root.store.has('Plan (2).inkpad') && root.store.has('Hidden (2).inkpad'))
  const files = [...root.store.keys()].sort()
  for (const rule of ['skip', 'keep-both', 'overwrite-newer']) {
    const again = await lib.restoreBackup(backup, device, { ...quick, conflict: rule })
    assert.equal(again.created, 0, `${rule}: nothing added the second time`)
    assert.deepEqual([...root.store.keys()].sort(), files)
  }
  const plan = await lib.planRestore(backup, device)
  assert.equal(plan.toAdd, 0)
  assert.equal(hidden.content, '{"future":true}')
})

test('a device " (n)" file with different content is not mistaken for the backup diagram', async () => {
  const source = fakeBackend()
  source.seed('Plan')
  const backup = await backupOf(source)
  const root = memoryDir()
  const device = createDeviceBackend(root)
  const other = await root.getFileHandle('Plan (2).inkpad', { create: true })
  other.content = makeText('Plan (2)', '2026-02-02T00:00:00.000Z', { createdAt: '2020-01-01T00:00:00.000Z' })
  const result = await lib.restoreBackup(backup, device, quick)
  assert.equal(result.created, 1)
})

test('zip folder names that differ only in case get their own zip folders', async () => {
  const source = fakeBackend('drive')
  const upper = source.seedFolder('Design')
  const lower = source.seedFolder('design')
  source.seed('Plan', upper)
  source.seed('Plan', lower)
  const { bytes } = await lib.createBackup(source, quick)
  const names = openZip(bytes).entries.map((e) => e.name).sort()
  const files = names.filter((n) => n.startsWith('diagrams/'))
  assert.equal(files.length, 2)
  assert.equal(new Set(files.map((n) => n.toLowerCase())).size, 2, 'unique case-insensitively')
  assert.ok(files.some((n) => / \(2\)\/Plan\.inkpad$/.test(n)))
  const backup = await read(bytes)
  assert.deepEqual(backup.diagrams.map((d) => d.path.join('/')).sort(), ['Design', 'design'], 'the manifest keeps the real names')
})

test('blank titles and over-deep or over-long folder names are normalised so the backup reads back', async () => {
  const source = fakeBackend()
  let parent = null
  for (let i = 0; i < 30; i += 1) parent = source.seedFolder(i === 3 ? '   ' : `L${i}`, parent)
  source.seed('   ', parent)
  const long = source.seedFolder('x'.repeat(400))
  source.seed('Long folder', long)
  const { bytes } = await lib.createBackup(source, quick)
  const backup = await read(bytes)
  assert.equal(backup.damaged.length, 0)
  assert.equal(backup.diagrams.length, 2)
  assert.ok(backup.diagrams.some((d) => d.title === 'Untitled diagram' && d.path.length === 24 && d.path[3] === 'Folder'))
  assert.ok(backup.diagrams.some((d) => d.path[0].length === 300))
})

test('a library over the zip entry limit is refused before anything is read', async () => {
  const source = fakeBackend()
  let reads = 0
  source.loadText = async () => { reads += 1; return null }
  source.list = async () => ({ folders: [], documents: Array.from({ length: 65_535 }, (_, i) => ({ id: `x${i}`, title: `T${i}`, updatedAt: '2026-01-01T00:00:00.000Z', itemCount: 0, folderId: null })) })
  await assert.rejects(() => lib.createBackup(source, quick), /Back up to a folder instead/)
  assert.equal(reads, 0)
})

test('planRestore gives the event loop turns', async () => {
  const source = fakeBackend()
  for (let i = 0; i < 60; i += 1) source.seed(`Doc ${i}`)
  const backup = await backupOf(source)
  let yields = 0
  await lib.planRestore(backup, fakeBackend(), { yield: async () => { yields += 1 }, yieldEvery: 20 })
  assert.equal(yields, 2)
})

test('an expired sign-in or a full device stops the run with a clear sentence', async () => {
  const authError = Object.assign(new Error('Sign in to Google again to keep saving.'), { name: 'DriveAuthError' })
  const source = fakeBackend('drive')
  for (let i = 0; i < 4; i += 1) source.seed(`D${i}`)
  let reads = 0
  source.loadText = async () => { reads += 1; if (reads > 1) throw authError; return makeText('D0') }
  await assert.rejects(() => lib.createBackup(source, quick), /Google sign-in has expired.*No backup file was written/)
  assert.equal(reads, 2, 'the remaining diagrams are not tried')

  const full = fakeBackend()
  for (let i = 0; i < 4; i += 1) full.seed(`R${i}`)
  const backup = await backupOf(full)
  const target = fakeBackend()
  const quota = Object.assign(new Error('full'), { name: 'QuotaExceededError' })
  const realSave = target.save
  let saves = 0
  target.save = async (...args) => { saves += 1; if (saves > 1) throw quota; return realSave(...args) }
  const result = await lib.restoreBackup(backup, target, quick)
  assert.equal(result.created, 1)
  assert.match(result.stopped, /out of storage space/)
  assert.equal(saves, 2, 'no retry and no further diagrams after a full device')
})

test('retries: network errors, 429, 5xx and 403 rate limits yes; other 4xx no; Retry-After respected', async () => {
  const source = fakeBackend()
  source.seed('One')
  const backup = await backupOf(source)
  const attemptsFor = async (error) => {
    const target = fakeBackend()
    let attempts = 0
    target.save = async () => { attempts += 1; throw error }
    const waits = []
    await lib.restoreBackup(backup, target, { yield: noWait, random: () => 1, sleep: async (ms) => { waits.push(ms) } })
    return { attempts, waits }
  }
  assert.equal((await attemptsFor(new TypeError('Failed to fetch'))).attempts, 4)
  assert.equal((await attemptsFor(Object.assign(new Error('x'), { status: 429 }))).attempts, 4)
  assert.equal((await attemptsFor(Object.assign(new Error('x'), { status: 503 }))).attempts, 4)
  assert.equal((await attemptsFor(Object.assign(new Error('x'), { status: 403, reason: 'userRateLimitExceeded' }))).attempts, 4)
  assert.equal((await attemptsFor(Object.assign(new Error('x'), { status: 403, reason: 'forbidden' }))).attempts, 1)
  assert.equal((await attemptsFor(Object.assign(new Error('x'), { status: 400 }))).attempts, 1)
  assert.equal((await attemptsFor(Object.assign(new Error('x'), { status: 404 }))).attempts, 1)
  assert.deepEqual((await attemptsFor(Object.assign(new Error('x'), { status: 429, retryAfterMs: 5000 }))).waits, [5000, 5000, 5000])
  const capped = await attemptsFor(Object.assign(new Error('x'), { status: 500, retryAfterMs: 999_999 }))
  assert.ok(capped.waits.every((w) => w <= 30_000))
  const jitter = []
  const flaky = fakeBackend()
  flaky.save = async () => { throw new Error('net') }
  await lib.restoreBackup(backup, flaky, { yield: noWait, random: () => 0, sleep: async (ms) => { jitter.push(ms) } })
  assert.deepEqual(jitter, [200, 400, 800], 'jittered exponential back-off')
})

test('folder backup: files verified first, manifest last; a failure leaves INCOMPLETE.txt and no manifest', async () => {
  const source = sampleLibrary()
  const written = new Map()
  const order = []
  const writer = (failOn) => ({
    async makeDir() {},
    async writeFile(path, text) { order.push(path); written.set(path, text) },
    async readText(path) { return path === failOn ? 'corrupted' : written.get(path) ?? null },
  })
  await assert.rejects(() => lib.backupToFolder(source, writer('diagrams/HLD/Cache layer.inkpad'), quick), /could not be read back/)
  assert.ok(written.has('INCOMPLETE.txt'))
  assert.ok(!written.has('manifest.json'))
  written.clear(); order.length = 0
  await assert.rejects(() => lib.backupToFolder(source, writer('manifest.json'), quick), /manifest.json could not be read back/)
  assert.ok(written.has('INCOMPLETE.txt'))
  written.clear(); order.length = 0
  const ok = await lib.backupToFolder(source, writer(null), quick)
  assert.equal(ok.verified, true)
  assert.equal(order.at(-1), 'manifest.json')
  assert.ok(!written.has('INCOMPLETE.txt'))
})

test('a restore into a browser target reports a folder assignment that did not hold', async () => {
  const source = fakeBackend()
  const f = source.seedFolder('Work')
  source.seed('Task', f)
  const backup = await backupOf(source)
  const target = fakeBackend('browser')
  target.folderOf = async () => null // the browser backend swallowed the failed folder write
  const result = await lib.restoreBackup(backup, target, quick)
  assert.equal(result.created, 1)
  assert.equal(result.failed.length, 1)
  assert.match(result.failed[0].reason, /could not be put into its folder/)
  const good = fakeBackend('browser')
  good.folderOf = async (id) => good.docs.get(id).folderId
  const ok = await lib.restoreBackup(backup, good, quick)
  assert.equal(ok.failed.length, 0)
})

test('a backup or restore refuses to start while another job runs; the open diagram is flushed and protected', async () => {
  const { createBackupApi, JOB_RUNNING_MESSAGE } = await loadModule('app/backupActions.ts')
  const source = fakeBackend()
  const openId = source.seed('Open one', null, '2026-01-01T00:00:00.000Z', makeText('Open one', '2026-01-01T10:00:00.000Z'))
  const other = fakeBackend()
  other.seed('Open one', null, '2026-07-01T10:00:00.000Z')
  const backup = await backupOf(other)
  const events = []
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const realSave = source.save
  source.save = async (...args) => { events.push('save'); await gate; return realSave(...args) }
  const lock = { current: false }
  const api = createBackupApi({
    storageKind: 'browser', storageLabel: 'Browser', locked: false, folderSupported: false,
    getBackend: () => source, getStarredIds: () => [], addLocalStars: () => {}, refreshLibrary: async () => {}, onBackedUp: () => {},
    jobLock: lock, flushOpenDiagram: async () => { events.push('flush') }, getOpenDocumentId: () => openId,
  })
  const bigBackup = { ...backup, diagrams: [...backup.diagrams, { ...backup.diagrams[0], title: 'Fresh 2', file: 'diagrams/Fresh 2.inkpad' }] }
  const running = api.restore(bigBackup, 'current', 'overwrite-newer', () => {}, () => false)
  await new Promise((resolve) => setTimeout(resolve, 5))
  assert.equal(api.isBusy(), true)
  await assert.rejects(() => api.restore(backup, 'current', 'skip', () => {}, () => false), new RegExp(JOB_RUNNING_MESSAGE))
  await assert.rejects(() => api.runBackup('download', () => {}, () => false), new RegExp(JOB_RUNNING_MESSAGE))
  release()
  const result = await running
  assert.equal(api.isBusy(), false)
  assert.equal(events[0], 'flush', 'the open diagram is flushed before the restore starts')
  assert.equal(result.notes.some((n) => n.reason === 'Open now — close it and restore again'), true)
  assert.equal(source.docs.get(openId).updatedAt, '2026-01-01T00:00:00.000Z', 'the open diagram was not overwritten')
})

// ---- round 14: back up one folder (#349) -------------------------------------------------------------------------------

function folderLibrary() {
  const b = fakeBackend('browser')
  const lld = b.seedFolder('LLD')
  const pay = b.seedFolder('Payments', lld)
  const deep = b.seedFolder('Refund rules', pay)
  const hld = b.seedFolder('HLD')
  b.seedFolder('Empty sibling', lld)
  b.ids = {
    top: b.seed('Scratch'),
    a: b.seed('Order flow', lld),
    b: b.seed('Refunds', pay),
    c: b.seed('Edge cases', deep),
    d: b.seed('Cache layer', hld),
  }
  b.folderIds = { lld, pay, deep, hld }
  return b
}

test('folder backup: the folder and its subfolders only, with full paths; siblings and the top level are left out', async () => {
  const source = folderLibrary()
  const before = JSON.stringify([...source.docs])
  const { bytes, report } = await lib.createBackup(source, { ...quick, folderId: source.folderIds.pay, starredIds: [source.ids.c] })
  assert.equal(report.verified, true)
  assert.equal(report.diagrams, 2)
  const backup = await read(bytes)
  assert.deepEqual(backup.scope, { folder: ['LLD', 'Payments'] })
  assert.deepEqual(backup.diagrams.map((d) => `${d.path.join('/')}|${d.title}`).sort(), ['LLD/Payments/Refund rules|Edge cases', 'LLD/Payments|Refunds'])
  assert.deepEqual(backup.folders.map((f) => f.path.join('/')), ['LLD/Payments', 'LLD/Payments/Refund rules'])
  assert.equal(backup.diagrams.find((d) => d.title === 'Edge cases').starred, true)
  assert.equal(backup.diagrams.find((d) => d.title === 'Refunds').starred, false)
  assert.equal(JSON.stringify([...source.docs]), before) // the source is only read
  assert.equal(source.calls.length, 0)
  // a whole-library backup has no scope key
  const whole = await read((await lib.createBackup(source, quick)).bytes)
  assert.equal(whole.scope, undefined)
  assert.equal(whole.diagrams.length, 5)
})

test('folder backup: a missing folder is refused and a folder with nothing in it backs up empty', async () => {
  const source = folderLibrary()
  await assert.rejects(() => lib.createBackup(source, { ...quick, folderId: 'nope' }), /no longer in the library/)
  const empty = [...source.folders.values()].find((f) => f.name === 'Empty sibling')
  const backup = await read((await lib.createBackup(source, { ...quick, folderId: empty.id })).bytes)
  assert.equal(backup.diagrams.length, 0)
  assert.deepEqual(backup.folders.map((f) => f.path.join('/')), ['LLD/Empty sibling'])
})

test('folder backup restores into an empty library at the same place, and twice with Skip adds nothing', async () => {
  const source = folderLibrary()
  const backup = await read((await lib.createBackup(source, { ...quick, folderId: source.folderIds.pay })).bytes)
  const target = fakeBackend()
  const first = await lib.restoreBackup(backup, target, { ...quick, conflict: 'skip' })
  assert.equal(first.created, 2)
  assert.deepEqual(await library(target), ['LLD/Payments/Refund rules|Edge cases', 'LLD/Payments|Refunds'])
  const folderCount = target.folders.size
  const second = await lib.restoreBackup(backup, target, { ...quick, conflict: 'skip' })
  assert.equal(second.created, 0)
  assert.equal(second.skipped, 2)
  assert.equal(target.docs.size, 2)
  assert.equal(target.folders.size, folderCount)
})

test('folder backup: a corrupt entry is reported and the rest of the folder still restores', async () => {
  const source = folderLibrary()
  const { bytes } = await lib.createBackup(source, { ...quick, folderId: source.folderIds.lld })
  const entry = openZip(bytes).entries.find((e) => e.name.endsWith('Refunds.inkpad'))
  const damaged = new Uint8Array(bytes)
  damaged[entry.offset + 30 + enc.encode(entry.name).length + 5] ^= 0xff
  const result = await lib.readBackup(damaged)
  assert.equal(result.ok, true)
  assert.equal(result.backup.damaged.length, 1)
  assert.equal(result.backup.diagrams.length, 2)
  const target = fakeBackend()
  const restored = await lib.restoreBackup(result.backup, target, quick)
  assert.equal(restored.created, 2)
  assert.equal(restored.damaged.length, 1)
})

test('folder backup: the same file format, an unknown scope shape is ignored, and the name carries the folder', async () => {
  assert.equal(lib.backupFileName(new Date(2026, 10, 29), 'Payments / v2'), 'InkPad-backup-Payments - v2-2026-11-29.inkpadbackup')
  assert.equal(lib.backupFileName(new Date(2026, 10, 29)), 'InkPad-backup-2026-11-29.inkpadbackup')
  const files = [{ name: 'manifest.json', data: enc.encode(JSON.stringify({ format: 'inkpad-backup', version: 1, createdAt: 'x', scope: { folder: 'not a list' }, diagrams: [] })) }]
  const parsed = await lib.readBackup(writeZip(files))
  assert.equal(parsed.ok, true)
  assert.equal(parsed.backup.scope, undefined)
  // backing up to a device folder honours the scope too
  const source = folderLibrary()
  const written = new Map()
  const writer = { async makeDir() {}, async writeFile(path, text) { written.set(path, text) }, async readText(path) { return written.get(path) ?? null } }
  const report = await lib.backupToFolder(source, writer, { ...quick, folderId: source.folderIds.hld })
  assert.equal(report.diagrams, 1)
  assert.equal(JSON.parse(written.get('manifest.json')).scope.folder[0], 'HLD')
})

test('folder backup wiring: Library folder actions and the Storage panel open the dialog limited to that folder', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')
  const [home, panel, dialog, actions, app] = await Promise.all([src('app/HomeScreen.tsx'), src('StoragePanel.tsx'), src('app/BackupDialog.tsx'), src('app/backupActions.ts'), src('App.tsx')])
  assert.match(home, /props\.onBackupFolder && <button[^>]*onClick=\{\(\) => props\.onBackupFolder\?\.\(\{ id: hereFolder\.id, name: hereFolder\.name \}\)\}>Back up this folder<\/button>/)
  assert.match(panel, /props\.openFolder && <button[\s\S]{0,200}props\.onOpenBackup\('backup-download', props\.openFolder/)
  assert.match(dialog, /api\.runBackup\([\s\S]{0,160}cancelRef\.current, folder\)/)
  assert.match(actions, /folderId: folder\.id/)
  assert.match(actions, /backupFileName\(new Date\(\), folder\?\.name\)/)
  assert.match(actions, /if \(!folder\) noteBackup\(report, backend\.kind, store\)[\s\S]{0,500}if \(!folder\) noteBackup/)
  assert.match(app, /onBackupFolder=\{\(folder\) => \{[^}]*setBackupFolder\(folder\)/)
  assert.match(app, /openFolder=\{folders\.find/)
})
