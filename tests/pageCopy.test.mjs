import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'

const copy = await loadModule('pageCopy.ts')
const format = await loadModule('documentFormat.ts')
const text = await loadModule('textLayout.ts')
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')
const NOW = '2026-11-29T12:00:00.000Z'

const label = (id, value) => text.createTextObject(id, 10 * id, 20, value, '#202124', 28)

function source() {
  return format.createDocument({
    title: 'Chat system', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-02-01T00:00:00.000Z',
    template: 'dotted', background: 'warm', spacing: 'wide', sheetHeight: 2000, sketchy: true, board: 'chalk', canvas: 'lanes', marks: 'bold', layout: 'scroll',
    lanes: { dir: 'cols', count: 3, names: ['A', 'B', 'C'] }, size: 'slide',
    items: [label(1, 'page one')],
    extraPages: [[label(2, 'page two'), label(3, 'more')], [label(4, 'page three')]],
    pageNames: ['Intro', 'Design', ''],
  })
}

test('pageCopyDocument: only that page, ids and text kept, other pages absent', () => {
  const doc = source()
  const made = copy.pageCopyDocument(doc, 1, NOW)
  assert.equal(format.documentPageCount(made), 1)
  assert.equal(made.pages, undefined)
  assert.equal(made.version, format.DOCUMENT_VERSION)
  assert.deepEqual(made.items.map((item) => item.id), [2, 3])
  assert.deepEqual(made.items.map((item) => item.text), ['page two', 'more'])
  assert.equal(made.createdAt, NOW)
  assert.equal(made.updatedAt, NOW)
  assert.notEqual(made.items[0], doc.pages[0].items[0], 'items are copies')
})

test('pageCopyDocument: page settings of the diagram are kept', () => {
  const doc = source()
  const made = copy.pageCopyDocument(doc, 0, NOW)
  assert.deepEqual(made.page, doc.page)
  assert.equal(made.page.size, 'slide')
  assert.equal(made.page.board, 'chalk')
  assert.equal(made.page.layout, 'scroll')
  assert.equal(made.page.sketchy, true)
  assert.deepEqual(made.page.lanes, { dir: 'cols', count: 3, names: ['A', 'B', 'C'] })
})

test('pageCopyDocument: page name kept; title uses the page name or "page n"', () => {
  const doc = source()
  assert.deepEqual(copy.pageCopyDocument(doc, 1, NOW).pageNames, ['Design'])
  assert.equal(copy.pageCopyDocument(doc, 1, NOW).title, 'Chat system – Design')
  const unnamed = copy.pageCopyDocument(doc, 2, NOW)
  assert.equal(unnamed.pageNames, undefined, 'an unnamed page writes no names')
  assert.equal(unnamed.title, 'Chat system – page 3')
  assert.equal(copy.pageCopyTitle('', 0), 'Untitled diagram – page 1')
  assert.ok(copy.pageCopyTitle('x'.repeat(300), 0).length <= format.MAX_TITLE_LENGTH)
  assert.match(copy.pageCopyTitle('x'.repeat(300), 4), / – page 5$/)
})

test('pageCopyDocument: source untouched, bad index is null, round trip is not lossy', () => {
  const doc = source()
  const before = format.stringifyDocument(doc)
  const made = copy.pageCopyDocument(doc, 2, NOW)
  assert.equal(format.stringifyDocument(doc), before)
  assert.equal(copy.pageCopyDocument(doc, 3, NOW), null)
  assert.equal(copy.pageCopyDocument(doc, -1, NOW), null)
  assert.equal(copy.pageCopyDocument(doc, 1.5, NOW), null)
  for (const index of [0, 1, 2]) {
    const page = copy.pageCopyDocument(doc, index, NOW)
    const parsed = format.parseDocument(format.stringifyDocument(page))
    assert.equal(parsed.ok, true)
    assert.equal(format.isLossyParse(parsed.document), false)
    assert.equal(parsed.droppedItems, 0)
    assert.deepEqual(parsed.document, page)
  }
  assert.equal(made.items[0].text, 'page three')
  const single = format.createDocument({ template: 'blank', background: 'white', items: [label(1, 'solo')] })
  assert.equal(copy.pageCopyDocument(single, 0, NOW).items[0].text, 'solo')
})

test('wiring: palette, page overview and desktop chip menu copy a page; toast offers Open; new diagram saved in the same folder', async () => {
  const app = await read('App.tsx')
  assert.match(app, /id: 'page:copyToDiagram', label: 'Copy page to a new diagram'/)
  assert.match(app, /showActionToast\(`Copied to \$\{made\.title\}`, \{ label: 'Open'/)
  assert.match(app, /onCopyToDiagram=\{/)
  const documents = await read('app/useDocuments.ts')
  assert.match(documents, /pageCopyDocument\(buildCurrentDocument\(\), pageIndex\)/)
  assert.match(documents, /backend\.save\(null, made, folderId\)/)
  assert.match(await read('app/PageOverview.tsx'), /Copy to new diagram/)
  assert.match(await read('app/PageControls.tsx'), /Copy page to a new diagram/)
})
