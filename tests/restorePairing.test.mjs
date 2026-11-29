import assert from 'node:assert/strict'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'

const lib = await loadModule('libraryBackup.ts')
const { createDocument, stringifyDocument } = await loadModule('documentFormat.ts')

const noWait = async () => undefined
const quick = { yield: noWait, sleep: noWait }
const doc = (title, updatedAt) => createDocument({ title, template: 'blank', background: 'white', items: [], updatedAt, createdAt: '2026-01-01T00:00:00.000Z' })
const entry = (file, path, title, updatedAt) => ({ file, path, title, updatedAt, starred: false, text: stringifyDocument(doc(title, updatedAt)) })

function memory() {
  let n = 0
  const docs = new Map(); const folders = new Map()
  return {
    kind: 'browser', docs, folders,
    async list() { return { documents: [...docs].map(([id, d]) => ({ id, title: d.title, updatedAt: d.updatedAt, itemCount: 0, folderId: d.folderId })), folders: [...folders.values()] } },
    async load() { return null },
    loadText: async (id) => docs.get(id)?.text ?? null,
    async save(id, document, folderId) { const k = id ?? `d${++n}`; docs.set(k, { text: stringifyDocument(document), folderId, updatedAt: document.updatedAt, title: document.title }); return k },
    async createFolder(name, parentId, reuse) {
      const e = [...folders.values()].find((f) => (f.parentId ?? null) === parentId && f.name.toLowerCase() === name.toLowerCase())
      if (e && reuse) return e.id
      const id = `f${++n}`; folders.set(id, { id, name, parentId, createdAt: 'x' }); return id
    },
    async remove() { throw new Error('never') }, async move() { throw new Error('never') }, async deleteFolder() { throw new Error('never') }, async renameFolder() { throw new Error('never') },
  }
}

test('selecting only the second of two same-named diagrams keeps the full-backup pairing (skip and overwrite-newer)', async () => {
  const backup = {
    version: 1, createdAt: '2026-10-01T00:00:00.000Z', source: { kind: 'browser', label: 'x' },
    folders: [{ path: ['F'], createdAt: 'x' }],
    diagrams: [entry('diagrams/F/Plan.inkpad', ['F'], 'Plan', '2026-09-01T10:00:00.000Z'), entry('diagrams/F/Plan (2).inkpad', ['F'], 'Plan', '2026-09-02T10:00:00.000Z')],
    damaged: [], failedAtBackup: [],
  }
  for (const conflict of ['skip', 'overwrite-newer']) {
    const target = memory()
    const folderId = await target.createFolder('F', null, true)
    const existingId = await target.save(null, doc('Plan', '2026-05-01T10:00:00.000Z'), folderId)
    const before = target.docs.get(existingId).text
    const selected = new Set(['diagrams/F/Plan (2).inkpad'])
    const plan = await lib.planRestore(backup, target, { selected, yield: noWait })
    assert.equal(plan.entries['diagrams/F/Plan (2).inkpad'], 'new', `preview: second one is new (${conflict})`)
    assert.equal(plan.toAdd, 1)
    assert.equal(plan.existing, 0)
    const report = await lib.restoreBackup(backup, target, { ...quick, conflict, selected })
    assert.equal(report.created, 1, `created (${conflict})`)
    assert.equal(report.overwritten, 0)
    assert.equal(report.skipped, 0)
    assert.equal(report.notSelected, 1)
    assert.equal(target.docs.get(existingId).text, before, 'the existing Plan is untouched')
    assert.equal([...target.docs.values()].filter((d) => d.title === 'Plan').length, 2)
  }
})

test('selecting only the first of two same-named diagrams still pairs it with the existing one', async () => {
  const backup = {
    version: 1, createdAt: '2026-10-01T00:00:00.000Z', source: { kind: 'browser', label: 'x' }, folders: [{ path: ['F'], createdAt: 'x' }],
    diagrams: [entry('a.inkpad', ['F'], 'Plan', '2026-09-01T10:00:00.000Z'), entry('b.inkpad', ['F'], 'Plan', '2026-09-02T10:00:00.000Z')],
    damaged: [], failedAtBackup: [],
  }
  const target = memory()
  const folderId = await target.createFolder('F', null, true)
  await target.save(null, doc('Plan', '2026-05-01T10:00:00.000Z'), folderId)
  const report = await lib.restoreBackup(backup, target, { ...quick, conflict: 'skip', selected: new Set(['a.inkpad']) })
  assert.equal(report.skipped, 1)
  assert.equal(report.created, 0)
})
