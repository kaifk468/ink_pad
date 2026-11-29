import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { loadModule } from './helpers/loadModule.mjs'

const sel = await loadModule('restoreSelection.ts')
const lib = await loadModule('libraryBackup.ts')
const { createDocument, stringifyDocument } = await loadModule('documentFormat.ts')

const noWait = async () => undefined
const quick = { yield: noWait, sleep: noWait }
const text = (title) => stringifyDocument(createDocument({ title, template: 'blank', background: 'white', items: [], updatedAt: '2026-05-01T10:00:00.000Z', createdAt: '2026-01-01T00:00:00.000Z' }))
const entry = (file, path, title) => ({ file, path, title, updatedAt: '2026-05-01T10:00:00.000Z', starred: false, text: text(title) })
const model = () => ({
  version: 1, createdAt: '2026-06-01T00:00:00.000Z', source: { kind: 'browser', label: 'x' },
  folders: [
    { path: ['LLD'], createdAt: 'x' }, { path: ['LLD', 'Payments'], createdAt: 'x' }, { path: ['HLD'], createdAt: 'x' }, { path: ['Empty'], createdAt: 'x' },
  ],
  diagrams: [
    entry('diagrams/Scratch.inkpad', [], 'Scratch'),
    entry('diagrams/LLD/Order flow.inkpad', ['LLD'], 'Order flow'),
    entry('diagrams/LLD/Payments/Refunds.inkpad', ['LLD', 'Payments'], 'Refunds'),
    entry('diagrams/HLD/Cache.inkpad', ['HLD'], 'Cache layer'),
  ],
  damaged: [], failedAtBackup: [],
})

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
const titles = (b) => [...b.docs.values()].map((d) => d.title).sort()
const folderNames = (b) => [...b.folders.values()].map((f) => f.name).sort()

test('tree is built from folder records and diagram paths, nested, folders first', () => {
  const tree = sel.buildRestoreTree(model())
  assert.deepEqual(tree.roots.map((n) => n.kind === 'folder' ? n.name : n.title), ['Empty', 'HLD', 'LLD', 'Scratch'])
  const lld = tree.roots.find((n) => n.name === 'LLD')
  assert.deepEqual(lld.children.map((n) => n.kind === 'folder' ? n.name : n.title), ['Payments', 'Order flow'])
  assert.equal(lld.diagrams, 2)
  assert.equal(tree.diagramFiles.length, 4)
  assert.equal(sel.selectAll(tree).size, tree.keys.length)
  assert.equal(sel.selectionCounts(tree, sel.selectAll(tree)).selected, 4)
  assert.equal(sel.selectionCounts(tree, sel.selectNone()).selected, 0)
})

test('folder toggle ticks and unticks the subtree; tri-state follows', () => {
  const tree = sel.buildRestoreTree(model())
  const lld = tree.roots.find((n) => n.name === 'LLD')
  let s = sel.toggleFolder(lld, sel.selectNone())
  assert.equal(sel.folderState(lld, s), 'all')
  assert.ok(s.has('diagrams/LLD/Payments/Refunds.inkpad') && s.has('diagrams/LLD/Order flow.inkpad'))
  assert.equal(sel.selectionCounts(tree, s).selected, 2)
  s = sel.toggleDiagram('diagrams/LLD/Order flow.inkpad', s)
  assert.equal(sel.folderState(lld, s), 'some')
  assert.equal(sel.folderState(lld.children[0], s), 'all')
  s = sel.toggleFolder(lld, s) // some -> all
  assert.equal(sel.folderState(lld, s), 'all')
  s = sel.toggleFolder(lld, s) // all -> none
  assert.equal(sel.folderState(lld, s), 'none')
  assert.equal(s.size, 0)
})

test('filter hides rows only, case-insensitively, keeping ancestors of matches', () => {
  const tree = sel.buildRestoreTree(model())
  const names = (q) => sel.visibleRows(tree, q).map((r) => r.node.kind === 'folder' ? `[${r.node.name}]` : r.node.title)
  assert.equal(names('').length, 8)
  assert.deepEqual(names('REFUNDS'), ['[LLD]', '[Payments]', 'Refunds'])
  assert.deepEqual(names('hld'), ['[HLD]', 'Cache layer'], 'a folder name match shows its contents')
  assert.deepEqual(names('zzz'), [])
  const all = sel.selectAll(tree)
  names('refunds')
  assert.equal(sel.selectionCounts(tree, all).selected, 4, 'filtering never changes ticks')
})

test('restore with a selection brings back only ticked diagrams and the folders they need', async () => {
  const backup = model()
  const tree = sel.buildRestoreTree(backup)
  const selected = sel.toggleDiagram('diagrams/LLD/Payments/Refunds.inkpad', sel.selectNone())
  const target = memory()
  const plan = await lib.planRestore(backup, target, { selected })
  assert.equal(plan.diagrams, 1); assert.equal(plan.notSelected, 3); assert.equal(plan.foldersToCreate, 2)
  const report = await lib.restoreBackup(backup, target, { ...quick, selected })
  assert.equal(report.created, 1); assert.equal(report.notSelected, 3)
  assert.deepEqual(titles(target), ['Refunds'])
  assert.deepEqual(folderNames(target), ['LLD', 'Payments'])
  // a ticked empty folder is recreated
  const t2 = memory()
  const empty = tree.roots.find((n) => n.name === 'Empty')
  const r2 = await lib.restoreBackup(backup, t2, { ...quick, selected: sel.toggleFolder(empty, sel.selectNone()) })
  assert.equal(r2.created, 0); assert.equal(r2.notSelected, 4)
  assert.deepEqual(folderNames(t2), ['Empty'])
})

test('skip twice makes no duplicates; undefined selection equals the old behaviour', async () => {
  const backup = model()
  const selected = new Set(['diagrams/Scratch.inkpad', 'diagrams/HLD/Cache.inkpad'])
  const target = memory()
  const a = await lib.restoreBackup(backup, target, { ...quick, selected })
  const b = await lib.restoreBackup(backup, target, { ...quick, selected })
  assert.equal(a.created, 2); assert.equal(b.created, 0); assert.equal(b.skipped, 2)
  assert.equal(target.docs.size, 2)
  const full = memory()
  const all = await lib.restoreBackup(backup, full, quick)
  assert.equal(all.created, 4); assert.equal(all.notSelected, 0)
  assert.deepEqual(folderNames(full), ['Empty', 'HLD', 'LLD', 'Payments'])
  const viaAll = memory()
  const r = await lib.restoreBackup(backup, viaAll, { ...quick, selected: sel.selectAll(sel.buildRestoreTree(backup)) })
  assert.deepEqual(titles(viaAll), titles(full)); assert.deepEqual(folderNames(viaAll), folderNames(full)); assert.equal(r.notSelected, 0)
})

test('the dialog has the tree with checkboxes, a filter, All / None, a summary and a disabled Restore at 0', async () => {
  const dialog = await readFile(new URL('../src/app/BackupDialog.tsx', import.meta.url), 'utf8')
  assert.match(dialog, /type="checkbox"/)
  assert.match(dialog, /indeterminate = state === 'some'/)
  assert.match(dialog, /Filter by name/)
  assert.match(dialog, />All<\/button>/)
  assert.match(dialog, />None<\/button>/)
  assert.match(dialog, /diagrams selected/)
  assert.match(dialog, /selectedCount === 0/)
  assert.match(dialog, /not selected/)
  const css = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8')
  assert.match(css, /\.backup-dialog \.backup-tree-row \{[^}]*min-height: 44px/)
})
