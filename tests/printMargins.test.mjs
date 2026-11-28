import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const pm = await loadModule('printMargins.ts')
const app = await readAppSource()
const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8')
const css = read('styles.css')

test('the guide applies to A4, A5 and Letter only, in both orientations', () => {
  for (const size of ['a4', 'a5', 'letter']) assert.equal(pm.printMarginsApply(size), true)
  for (const size of [undefined, 'wide', 'slide', 'slide43', 'tall', 'custom', 'nope']) assert.equal(pm.printMarginsApply(size), false)
  assert.equal(pm.printMarginsVisible(true, 'a4'), true)
  assert.equal(pm.printMarginsVisible(false, 'a4'), false)
  assert.equal(pm.printMarginsVisible(true, 'slide'), false)
  assert.equal(pm.PRINT_MARGIN_UNITS, 75)
})

test('the switch is remembered per device and survives broken storage', () => {
  const store = new Map()
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }
  assert.equal(pm.readPrintMargins(storage), false)
  pm.writePrintMargins(storage, true)
  assert.equal(store.get('inkpad.printMargins'), '1')
  assert.equal(pm.readPrintMargins(storage), true)
  pm.writePrintMargins(storage, false)
  assert.equal(pm.readPrintMargins(storage), false)
  const broken = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
  assert.equal(pm.readPrintMargins(broken), false)
  assert.doesNotThrow(() => pm.writePrintMargins(broken, true))
  assert.equal(pm.readPrintMargins(null), false)
})

test('the guide is a CSS child of the sheet layer: not in exports, thumbnails or per-stroke drawing', () => {
  assert.match(app, /printMarginsVisible\(printMargins, pageSpec\.size\) \? <div className="print-margins" style=\{\{ \.\.\.printMarginsBox\(sheetFrame\), borderColor: palette\.ink \}\} \/> : null/)
  assert.match(css, /\.sheet-layer \.print-margins \{[^}]*border: 3px dashed[^}]*pointer-events: none/)
  for (const file of ['sheetExport.ts', 'thumbnail.ts', 'pagePdf.ts']) assert.doesNotMatch(read(file), /printMargins|print-margins/)
  assert.match(app, /view:printMargins', label: 'Print margins'/)
  assert.match(app, /readPrintMargins\(window\.localStorage\)/)
})

test('both menus show the Print margins row in the Page section, on paper sizes only', () => {
  const picker = read('app/PageSizePicker.tsx')
  assert.match(picker, /export function PrintMarginsRow/)
  assert.match(picker, /!printMarginsApply\(props\.pageSpec\?\.size\)\) return null/)
  assert.match(picker, /Print margins/)
  assert.match(read('app/TopLeftBar.tsx'), /<PrintMarginsRow variant="menu"/)
  assert.match(read('app/DesktopMenuSheet.tsx'), /<PrintMarginsRow variant="ms"/)
  assert.match(app, /onPrintMargins=\{choosePrintMargins\}/)
  assert.match(app, /sheetEnlarged=\{sheetEnlarged\}\s+printMargins=\{printMargins\}/)
})
