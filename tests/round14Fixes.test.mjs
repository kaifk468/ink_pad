import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const lib = await loadModule('libraryBackup.ts')
const view = await loadModule('viewport.ts')
const pm = await loadModule('printMargins.ts')
const { createDocument, stringifyDocument } = await loadModule('documentFormat.ts')
const app = await readAppSource()
const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8')
const quick = { yield: async () => undefined, sleep: async () => undefined }

const makeText = (title) => stringifyDocument(createDocument({ title, template: 'blank', background: 'white', items: [], updatedAt: '2026-05-01T10:00:00.000Z', createdAt: '2026-01-01T00:00:00.000Z' }))
const newerText = (title) => JSON.stringify({ ...JSON.parse(makeText(title)), version: 9999 })

function backendWith({ documents = [], unlisted = [], texts = {}, pending = null } = {}) {
  const folders = [
    { id: 'fA', name: 'LLD', parentId: null, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'fB', name: 'Other', parentId: null, createdAt: '2026-01-01T00:00:00.000Z' },
  ]
  const backend = {
    kind: 'device',
    async list() { return { documents, folders, unlisted } },
    async loadText(id) { return texts[id] ?? null },
  }
  if (pending) backend.hasPendingChanges = async (id) => pending.has(id)
  return backend
}
const summary = (id, title, folderId) => ({ id, title, updatedAt: '2026-05-01T10:00:00.000Z', itemCount: 0, folderId })

test('a folder backup keeps the folder\'s unlisted files and leaves out other folders\' (#9)', async () => {
  const backend = backendWith({
    documents: [summary('d1', 'Listed', 'fA')],
    unlisted: [
      { ...summary('u1', 'Newer', 'fA') },
      { ...summary('u2', 'Broken', 'fA'), unreadable: 'Could not be read.' },
      { ...summary('u3', 'Elsewhere', 'fB') },
      { ...summary('u4', 'Root file', null) },
    ],
    texts: { d1: makeText('Listed'), u1: newerText('Newer'), u3: newerText('Elsewhere'), u4: newerText('Root file') },
  })
  const { report } = await lib.createBackup(backend, { ...quick, folderId: 'fA' })
  assert.equal(report.diagrams, 2, 'Listed + Newer')
  assert.deepEqual(report.keptAsIs.map((issue) => issue.title), ['Newer'])
  assert.deepEqual(report.failed.map((issue) => issue.title), ['Broken'])
  const whole = await lib.createBackup(backend, { ...quick })
  assert.equal(whole.report.diagrams, 4, 'the whole-library backup still has every unlisted file that can be read')
})

test('diagrams with changes not yet on Google Drive are listed as failed, so "Last backup" is not written (#10)', async () => {
  const backend = backendWith({
    documents: [summary('d1', 'Synced', null), summary('d2', 'Pending', null)],
    texts: { d1: makeText('Synced'), d2: makeText('Pending') },
    pending: new Set(['d2']),
  })
  const { report } = await lib.createBackup(backend, quick)
  assert.equal(report.diagrams, 1)
  assert.deepEqual(report.failed, [{ title: 'Pending', reason: lib.PENDING_CHANGES_REASON }])
  assert.match(lib.PENDING_CHANGES_REASON, /have not reached Google Drive yet — open it online and back up again/)
})

test('a backup saves the open diagram first and the palette entry clears the folder scope (#10, #11)', () => {
  assert.match(read('app/backupActions.ts'), /runBackup:[\s\S]{0,400}await deps\.flushOpenDiagram\?\.\(\)[\s\S]{0,200}createBackup|runBackup:[\s\S]{0,400}await deps\.flushOpenDiagram\?\.\(\)/)
  assert.match(app, /id: 'storage:backup'[^\n]*setBackupFolder\(null\); setBackupDialog\('backup-download'\)/)
  assert.match(read('app/BackupDialog.tsx'), /backup\.scope &&[^\n]*Folder backup: \{backup\.scope\.folder\.join\(' \/ '\)\}/)
})

test('scroll layout: the code editor is committed on a page switch, the deleted-page Undo bar survives it (#1, #3)', () => {
  assert.match(app, /const goToPage = \(target: number, keepDeletedUndo = false\) => \{[\s\S]{0,400}if \(codeEditorRef\.current\) commitCodeEditor\(\)[\s\S]{0,100}if \(!keepDeletedUndo\) dismissDeletedPage\(\)[\s\S]{0,120}resetInteractionState\(\)/)
  assert.match(app, /const switchStackPage = [\s\S]{0,600}if \(codeEditorRef\.current\) commitCodeEditor\(\)[\s\S]{0,400}goToPage\(next, true\)/)
})

test('a pen or mouse press pins its page against the settle activation until the next viewport input (#2)', () => {
  assert.match(app, /pinnedStackPageRef\.current = pageIndexRef\.current/)
  assert.match(app, /clearTimeout\(stackRetryRef\.current\)/)
  assert.match(app, /const activateByView = \(\): boolean => \{[\s\S]{0,300}pinnedStackPageRef\.current === pageIndexRef\.current\) return false/)
  assert.match(app, /const applyViewport = \([^)]*\) => \{\s*pinnedStackPageRef\.current = null/)
})

test('a pen frame reuses the stack key and transform instead of rebuilding them (#4)', () => {
  assert.match(app, /const stackMemo = stackActive \? stackMemoFor\(viewport, view, penStrokeFrame\) : null/)
  assert.match(app, /const stackMemoFor = [\s\S]{0,300}if \(reuse && memo && memo\.pages === pages/)
  assert.doesNotMatch(app, /const stackNow: StackKey \| null = stackActive \? \{ pages/)
})

test('Fit width on the standard page is held by a zoom-out floor, in the sheet and the stack clamp (#5)', () => {
  const sheet = { x: 0, y: 0, width: 1240, height: 1754 }
  const w = 1000, h = 700
  const fit = view.fitWidthViewport({ scale: 1, offsetX: 0, offsetY: 0 }, w, sheet, view.DESK_MARGIN_PX)
  const cover = view.getCoverScale(w, h, sheet)
  assert.ok(fit.scale < cover, 'fit width is below the cover scale here')
  assert.ok(view.clampViewportToSheet(fit, w, h, 1754, view.DESK_MARGIN_PX, 1240).scale > fit.scale - 1e-9 && view.clampViewportToSheet(fit, w, h, 1754, view.DESK_MARGIN_PX, 1240).scale >= cover - 1e-9, 'without the floor the cover limit undoes it')
  const kept = view.clampViewportToSheet(fit, w, h, 1754, view.DESK_MARGIN_PX, 1240, false, fit.scale)
  assert.ok(Math.abs(kept.scale - fit.scale) < 1e-9)
  const stack = view.clampViewportToStack(fit, w, h, { top: 0, height: 1754 * 3 }, 1754, view.DESK_MARGIN_PX, 1240, false, fit.scale)
  assert.ok(Math.abs(stack.scale - fit.scale) < 1e-9)
  const band = view.rubberBandViewport(fit, w, h, 1754, view.DESK_MARGIN_PX, 1240, false, fit.scale)
  assert.ok(Math.abs(band.scale - fit.scale) < 1e-9, 'spring back target keeps the fit-width scale')
  const lower = view.clampViewportToSheet({ ...fit, scale: fit.scale / 2 }, w, h, 1754, view.DESK_MARGIN_PX, 1240, false, fit.scale)
  assert.ok(lower.scale >= fit.scale - 1e-9, 'the floor never goes below the fit-width scale')
  assert.match(app, /fitWidthFloorRef\.current = fitted\.scale/)
  assert.match(app, /fitsWholeSheet\(\), fitWidthFloorRef\.current \?\? undefined\)/)
})

test('the print margins guide is inset from the chosen page size and shown on stack sheets (#6)', () => {
  const box = pm.printMarginsBox({ width: 1240, baseHeight: 1754 })
  assert.deepEqual(box, { left: 75, top: 75, width: 1090, height: 1604 })
  assert.match(app, /printMarginsBox\(sheetFrame\)/)
  const stackSheet = app.slice(app.indexOf('className="sheet-layer stack-sheet"'))
  assert.match(stackSheet.slice(0, 1200), /\{printMarginsGuide\}/)
})

test('the PNG zip snapshots every page before the loop and guards a double start with a ref (#7)', () => {
  const docs = read('app/useDocuments.ts')
  assert.match(docs, /const exportPagesPng = [\s\S]{0,300}pagesPngRunningRef\.current\) return 'Already exporting'/)
  assert.match(docs, /const snapshot = hostRef\.current\.getPageItems\(\)\.map\(\(items\) => items\.slice\(\)\)/)
  assert.match(docs, /getImageExport\(index, \{ transparent, items: snapshot\[index\]/)
  assert.match(docs, /pagesPngRunningRef\.current = false\s*setPagesPngBusy\(false\)/)
})

test('toggling present mode in the separate layout does no redraw or autosave (#8)', () => {
  assert.match(app, /if \(seen && !seen\.scroll && pageLayout !== 'scroll' && seen\.present !== presentMode\) return\s*historyCacheRef\.current = null/)
})
