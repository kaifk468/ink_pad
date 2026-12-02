import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'

const ms = await loadModule('app/menuSections.ts')
const picker = await loadModule('boardPicker.ts')
const search = await loadModule('app/menuSearch.ts')
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')
const sheet = await read('app/DesktopMenuSheet.tsx')
const bar = await read('app/TopLeftBar.tsx')
const section = await read('app/MenuSection.tsx')

const memory = () => {
  const store = {}
  return { store, getItem: (key) => store[key] ?? null, setItem: (key, value) => { store[key] = value } }
}

test('first time: Board, Page and Preferences are open', () => {
  assert.deepEqual(ms.loadMenuSections(memory()), { board: true, page: true, preferences: true })
  assert.deepEqual(ms.parseMenuSections(null), ms.DEFAULT_MENU_SECTIONS)
})

test('parse is defensive: damaged text, wrong types and unknown keys keep the defaults', () => {
  for (const bad of ['', 'not json', '[]', '5', 'null', '"x"']) assert.deepEqual(ms.parseMenuSections(bad), ms.DEFAULT_MENU_SECTIONS, bad)
  assert.deepEqual(ms.parseMenuSections('{"board":false,"page":"no","preferences":1,"help":false}'), { board: false, page: true, preferences: true })
  assert.deepEqual(ms.parseMenuSections('{"board":false,"page":false,"preferences":false}'), { board: false, page: false, preferences: false })
})

test('serialise and save round-trip; unknown keys are not written', () => {
  const storage = memory()
  const state = { board: false, page: true, preferences: false }
  ms.saveMenuSections(state, storage)
  assert.equal(storage.store['inkpad.menuSections'], '{"board":false,"page":true,"preferences":false}')
  assert.deepEqual(ms.loadMenuSections(storage), state)
  assert.equal(ms.serializeMenuSections({ ...state, extra: true }), '{"board":false,"page":true,"preferences":false}')
})

test('blocked storage never throws and the defaults are used', () => {
  const broken = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
  assert.deepEqual(ms.loadMenuSections(broken), ms.DEFAULT_MENU_SECTIONS)
  assert.doesNotThrow(() => ms.saveMenuSections(ms.DEFAULT_MENU_SECTIONS, broken))
})

test('toggle and open', () => {
  const state = { board: true, page: false, preferences: true }
  assert.deepEqual(ms.toggleMenuSection(state, 'board'), { board: false, page: false, preferences: true })
  assert.equal(ms.openMenuSection(state, 'board'), state)
  assert.deepEqual(ms.openMenuSection(state, 'page'), { board: true, page: true, preferences: true })
  assert.deepEqual(state, { board: true, page: false, preferences: true })
})

test('a folded section still shows its rows while the search is looking for something', () => {
  const folded = { board: false, page: false, preferences: false }
  assert.equal(ms.isMenuSectionOpen(folded, 'board', false), false)
  assert.equal(ms.isMenuSectionOpen(folded, 'board', true), true)
  assert.equal(ms.isMenuSectionOpen({ ...folded, page: true }, 'page', false), true)
})

test('only Board, Page and Preferences fold; the other menu sections never do', () => {
  assert.equal(ms.collapsibleSectionOf('Board'), 'board')
  assert.equal(ms.collapsibleSectionOf('Page'), 'page')
  assert.equal(ms.collapsibleSectionOf('Preferences'), 'preferences')
  for (const name of ['Diagram', 'Help', 'Developer', 'Footer']) assert.equal(ms.collapsibleSectionOf(name), null)
})

test('board summary reads like "Chalkboard black · Grid"', () => {
  const state = (board, canvas, template = 'dotted', sketchy = false) => ms.boardSummary(picker.boardPickerState(board, sketchy, template, canvas))
  assert.equal(state('chalkblack', 'grid'), 'Chalkboard black · Grid')
  assert.equal(state('chalk', 'grid'), 'Chalkboard green · Grid')
  assert.equal(state(undefined, undefined), 'Clean light · Dots')
  assert.equal(state('dark', 'cornell', 'lined', true), 'Sketch dark · Cornell')
})

test('the search finds rows inside folded sections: every row still matches and the sheet opens the section for Enter', () => {
  const rows = [{ id: 'page-size', label: 'Page size', keywords: 'a4 portrait', actionable: false }, { id: 'snap', label: 'Snap and guides', actionable: true }]
  assert.deepEqual(search.filterMenuEntries(rows, 'a4').map((row) => row.id), ['page-size'])
  assert.match(sheet, /const searching = query\.trim\(\) !== ''/)
  assert.match(sheet, /open=\{isMenuSectionOpen\(props\.sections\.state, foldId, searching\)\}/)
  assert.match(sheet, /if \(folded\) props\.sections\.open\(folded\)/)
})

test('wiring: header button has a chevron, aria-expanded, aria-controls; body stays in the DOM', () => {
  assert.match(section, /<button className=\{`\$\{variant\}-fold/)
  assert.match(section, /aria-expanded=\{open\} aria-controls=\{panel\}/)
  assert.match(section, /hidden=\{!open\}/)
  assert.match(section, /fold-chevron/)
  assert.match(section, /type="button"/)
  assert.match(bar, /loadMenuSections\(\)/)
  assert.match(bar, /saveMenuSections\(next\)/)
  assert.match(bar, /<MenuSection id="preferences" variant="menu" title="Preferences"/)
  assert.match(bar, /summary=\{boardSummary\(picker\)\}/)
  assert.match(sheet, /const foldId = collapsibleSectionOf\(name\)/)
})
