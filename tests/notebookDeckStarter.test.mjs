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

test('Slide deck starter: Slide 16:9, separate pages, five named pages with headings, board kept', () => {
  const options = choice.newDiagramOptionsFor({ ...choice.DEFAULT_NEW_DIAGRAM_CHOICE, style: 'chalk', shade: 'black', layout: 'scroll', page: { size: 'a4' } })
  const deck = starters.NOTEBOOK_STARTERS.find((entry) => entry.id === 'deck')
  assert.equal(deck.label, 'Slide deck (16:9, 5 pages)')
  const parsed = format.parseDocument(format.stringifyDocument(starters.notebookStarterDocument('deck', options, context, NOW)))
  assert.equal(parsed.ok, true)
  assert.equal(format.isLossyParse(parsed.document), false)
  const document = parsed.document
  assert.equal(format.documentPageCount(document), 5)
  assert.deepEqual(document.pageNames, ['Title', 'Problem', 'Architecture', 'Trade-offs', 'Questions'])
  const pages = [document.items, ...document.pages.map((page) => page.items)]
  pages.forEach((items, index) => {
    assert.equal(items[0].kind, 'text')
    assert.equal(items[0].text, document.pageNames[index])
    assert.ok(items.length >= 2, 'a short prompt line follows the heading')
  })
  const ids = pages.flat().map((item) => item.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(document.page.size, 'slide')
  assert.equal(document.page.orient, undefined, 'Slide 16:9 is landscape by default')
  assert.equal(document.page.layout, undefined, 'separate pages')
  assert.equal(document.page.board, options.board, 'the picked board is kept')
})

test('wiring: deck starter is a chooser starter, not remembered', async () => {
  const source = await read('notebookStarters.ts')
  assert.match(source, /'interview' \| 'study' \| 'deck'/)
  assert.match(source, /id: 'deck', label: 'Slide deck \(16:9, 5 pages\)'/)
  const home = await read('app/HomeScreen.tsx')
  const click = home.slice(home.indexOf('NOTEBOOK_STARTERS.map'))
  assert.doesNotMatch(click.slice(0, click.indexOf('</div>')), /saveNewDiagramChoice/)
})
