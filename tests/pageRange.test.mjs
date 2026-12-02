import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const range = await loadModule('pageRange.ts')
const tall = await loadModule('pagesTallPng.ts')
const png = await loadModule('pagePngZip.ts')
const pdf = await loadModule('pagePdf.ts')
const app = await readAppSource()
const docs = readFileSync(new URL('../src/app/useDocuments.ts', import.meta.url), 'utf8')
const panel = readFileSync(new URL('../src/FilePanel.tsx', import.meta.url), 'utf8')

const parse = (text, count = 5, current = 2) => range.parsePageRange(text, count, current)
const ok = (text, expected, count, current) => assert.deepEqual(parse(text, count, current), { ok: true, indices: expected }, text)

test('all, empty and current', () => {
  ok('All', [0, 1, 2, 3, 4])
  ok('  aLL ', [0, 1, 2, 3, 4])
  ok('', [0, 1, 2, 3, 4])
  ok('Current', [2])
  ok('current page', [2])
  ok('Current page', [0], 5, 0)
})

test('single pages, lists, ranges, reversed, en dash, duplicates', () => {
  ok('3', [2])
  ok('2-4, 7', [1, 2, 3, 6], 8)
  ok('2 - 4 ,7', [1, 2, 3, 6], 8)
  ok('4-2', [1, 2, 3])
  ok('2–4', [1, 2, 3])
  ok('5, 1, 5, 1-2', [0, 1, 4])
  ok('1,', [0])
})

test('out of range and junk give a reason', () => {
  assert.deepEqual(parse('9'), { ok: false, reason: 'Pages 1-5 only' })
  assert.deepEqual(parse('0'), { ok: false, reason: 'Pages 1-5 only' })
  assert.deepEqual(parse('3-6'), { ok: false, reason: 'Pages 1-5 only' })
  for (const junk of ['abc', '2-', '-3', '1-2-3', ',', '2.5', 'all, 2', '2 4'])
    assert.deepEqual(parse(junk), { ok: false, reason: 'Use numbers like 2-4, 7' }, junk)
})

test('tall layout stacks only the chosen pages, in order', () => {
  const sheet = { width: 1000, height: 800 }
  const full = tall.tallPngLayout(sheet, 5, 100, 1)
  const subset = tall.tallPngLayout(sheet, 2, 100, 1)
  assert.equal(subset.tops.length, 2)
  assert.deepEqual(subset.tops, full.tops.slice(0, 2))
  assert.equal(subset.height, 800 * 2 + 100)
})

test('page edge width scales with the picture and is at least one pixel', () => {
  assert.equal(tall.tallPngEdgeWidth(1), 2)
  assert.equal(tall.tallPngEdgeWidth(2), 4)
  assert.equal(tall.tallPngEdgeWidth(0.1), 1)
})

test('file names and footer counters keep the original page numbers', () => {
  const names = png.pagePngZipEntries([{ pageIndex: 1, png: new Uint8Array([1]) }, { pageIndex: 6, png: new Uint8Array([2]) }]).map((e) => e.name)
  assert.deepEqual(names, ['page-2.png', 'page-7.png'])
  assert.equal(pdf.pdfFooterCounter(2, 12), '3 / 12')
})

test('wiring: Pages field, chosen indices in the three exports, edges in the tall PNG', () => {
  assert.match(panel, /<PagesField[^>]*range=\{props\.pagesRange\}/)
  assert.match(panel, /props\.pageCount >= 2 && <PagesField/)
  assert.equal((panel.match(/!props\.pagesRange\.ok/g) ?? []).length, 6)
  assert.match(app, /useState\(PAGE_RANGE_ALL\)/)
  assert.match(app, /exportPagesPdf\(only\)/)
  assert.match(app, /exportPagesPng\(scale, only\)/)
  assert.match(app, /exportAllPagesPng\(scale, only\)/)
  assert.match(docs, /exportPagesPdf = async \(only\?: readonly number\[\]\)/)
  assert.match(docs, /pdfFooterMarkup\(sheet, index, pageCount,/)
  assert.match(docs, /layout\.tops\[slot\]/)
  assert.match(docs, /if \(!transparent\) \{[\s\S]*sheetBorderColor\(palette\.theme\)[\s\S]*strokeRect/)
})

test('invalid range fails closed, resets on load, PDF filters the range', () => {
  assert.match(app, /exportPagesIndices = \(\)[^\n]*: null\)/)
  assert.equal((app.match(/if \(only === null\) return/g) ?? []).length, 3)
  assert.match(app, /loadDocument: \(loaded, startPage, atPageTop\) => \{\s*resetInteractionState\(\)\s*setInlineRename\(null\)\s*setExportPagesText\(PAGE_RANGE_ALL\)/)
  assert.match(docs, /const chosen = \(only \?\? Array\.from\(\{ length: pageCount \}[^\n]*\.filter\(\(index\) => index >= 0 && index < pageCount\)/)
})
