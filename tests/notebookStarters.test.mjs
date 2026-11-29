import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'

const starters = await loadModule('notebookStarters.ts')
const choice = await loadModule('newDiagramChoice.ts')
const format = await loadModule('documentFormat.ts')
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')
const context = { background: 'white' }
const NOW = '2026-11-29T10:00:00.000Z'

const roundTrip = (document) => {
  const parsed = format.parseDocument(format.stringifyDocument(document))
  assert.equal(parsed.ok, true)
  assert.equal(format.isLossyParse(parsed.document), false)
  assert.equal(parsed.droppedItems, 0)
  return parsed.document
}

test('Interview starter: four named pages, a heading on each, ids unique across pages', () => {
  const options = choice.newDiagramOptionsFor({ ...choice.DEFAULT_NEW_DIAGRAM_CHOICE, style: 'clean', dark: true, canvas: 'grid' })
  const document = roundTrip(starters.notebookStarterDocument('interview', options, context, NOW))
  assert.equal(format.documentPageCount(document), 4)
  assert.deepEqual(document.pageNames, ['Requirements', 'API and data', 'High-level design', 'Deep dive'])
  const pages = [document.items, ...document.pages.map((page) => page.items)]
  pages.forEach((items, index) => {
    const heading = items[0]
    assert.equal(heading.kind, 'text')
    assert.equal(heading.text, document.pageNames[index])
    assert.ok(heading.x < 200 && heading.y < 200, 'heading near the top-left')
    assert.equal(heading.color, '#202124', 'default ink follows the board')
  })
  assert.match(document.items[1].text, /Functional\nNon-functional\nScale estimates/)
  const ids = pages.flat().map((item) => item.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(format.getNextIds(pages.flat()).text, Math.max(...ids) + 1)
  assert.equal(document.page.board, options.board)
  assert.equal(document.page.canvas, 'grid')
  assert.equal(document.page.layout, undefined)
})

test('Interview starter keeps the picked page size and layout', () => {
  const options = choice.newDiagramOptionsFor({ ...choice.DEFAULT_NEW_DIAGRAM_CHOICE, layout: 'scroll', page: { size: 'letter' } })
  const document = roundTrip(starters.notebookStarterDocument('interview', options, context, NOW))
  assert.equal(document.page.layout, 'scroll')
  assert.equal(document.page.size, 'letter')
})

test('Study notes starter: A4 portrait, Lined, scroll, page 1 named Contents with a heading', () => {
  const options = choice.newDiagramOptionsFor({ ...choice.DEFAULT_NEW_DIAGRAM_CHOICE, style: 'chalk', shade: 'black', canvas: 'dotted', page: { size: 'slide' } })
  const document = roundTrip(starters.notebookStarterDocument('study', options, context, NOW))
  assert.equal(format.documentPageCount(document), 1)
  assert.deepEqual(document.pageNames, ['Contents'])
  assert.equal(document.items[0].text, 'Contents')
  assert.equal(document.page.template, 'lined')
  assert.equal(document.page.canvas, undefined)
  assert.equal(document.page.layout, 'scroll')
  assert.equal(document.page.size, 'a4')
  assert.equal(document.page.orient, undefined, 'A4 is portrait by default')
  assert.equal(document.page.board, options.board, 'the picked board is kept')
})

test('Starters add no new saved field and keep the file version', () => {
  const options = choice.newDiagramOptionsFor(choice.DEFAULT_NEW_DIAGRAM_CHOICE)
  const study = starters.notebookStarterDocument('study', options, context, NOW)
  const interview = starters.notebookStarterDocument('interview', options, context, NOW)
  assert.equal(study.version, format.DOCUMENT_VERSION)
  assert.equal(interview.version, format.MULTI_PAGE_VERSION)
  const known = new Set(['format', 'version', 'title', 'createdAt', 'updatedAt', 'page', 'items', 'pages', 'pageNames'])
  for (const document of [study, interview]) for (const key of Object.keys(document)) assert.ok(known.has(key), key)
})

test('wiring: chooser row, starter not remembered, document built in blankDocument', async () => {
  const home = await read('app/HomeScreen.tsx')
  assert.match(home, /Notebook \(tap one to create\)/)
  const click = home.slice(home.indexOf('NOTEBOOK_STARTERS.map'))
  assert.doesNotMatch(click.slice(0, click.indexOf('</div>')), /saveNewDiagramChoice/)
  assert.match(click, /props\.onNewDiagram\(here, options\.template, options, starter\.id\)/)
  const documents = await read('app/useDocuments.ts')
  assert.match(documents, /if \(options && starter\) return notebookStarterDocument\(starter, options/)
  assert.match(documents, /newDiagram\(template, options, starter\)/)
})
