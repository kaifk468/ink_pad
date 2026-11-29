import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const pdf = await loadModule('pagePdf.ts')
const ps = await loadModule('pageSize.ts')
const exp = await loadModule('exportOptions.ts')
const app = await readAppSource()
const filePanel = readFileSync(new URL('../src/FilePanel.tsx', import.meta.url), 'utf8')
const docs = readFileSync(new URL('../src/app/useDocuments.ts', import.meta.url), 'utf8')
const sheetOf = (spec) => ps.chosenSheetSize(spec)

test('paper sizes are their real size in points, swapped for landscape', () => {
  assert.deepEqual(pdf.pdfPageSize({ size: 'a4' }, sheetOf({ size: 'a4' })), { width: 595.28, height: 841.89 })
  assert.deepEqual(pdf.pdfPageSize({ size: 'a4', orient: 'landscape' }, sheetOf({ size: 'a4', orient: 'landscape' })), { width: 841.89, height: 595.28 })
  assert.deepEqual(pdf.pdfPageSize({ size: 'a5' }, sheetOf({ size: 'a5' })), { width: 419.53, height: 595.28 })
  assert.deepEqual(pdf.pdfPageSize({ size: 'letter' }, sheetOf({ size: 'letter' })), { width: 612, height: 792 })
})

test('other sizes and the standard page keep the sheet aspect with the longer side at 842 pt', () => {
  const standard = pdf.pdfPageSize({}, { width: 2500, height: 1500 })
  assert.equal(standard.width, 842)
  assert.equal(standard.height, 505.2)
  const slide = pdf.pdfPageSize({ size: 'slide' }, sheetOf({ size: 'slide' }))
  assert.equal(slide.width, 842)
  assert.ok(Math.abs(slide.height / slide.width - 1080 / 1920) < 0.001)
  const tall = pdf.pdfPageSize({ size: 'tall' }, sheetOf({ size: 'tall' }))
  assert.equal(tall.height, 842)
  assert.ok(Math.abs(tall.width / tall.height - 1400 / 4200) < 0.001)
})

test('an enlarged paper sheet grows its PDF page at the same scale', () => {
  const page = pdf.pdfPageSize({ size: 'a4' }, { width: 1240, height: 1754 * 2 })
  assert.equal(page.width, 595.28)
  assert.ok(Math.abs(page.height - 841.89 * 2) < 0.01)
})

test('raster size: about 150 dpi on paper, never more than 4 megapixels', () => {
  const a4 = sheetOf({ size: 'a4' })
  const ratio = pdf.pdfPixelRatio(pdf.pdfPageSize({ size: 'a4' }, a4), a4)
  assert.ok(Math.abs(ratio - 1) < 0.001, 'sheet units are about 150 per inch')
  assert.deepEqual(pdf.pdfPixelSize(a4, ratio), { width: 1240, height: 1754 })
  const big = { width: 5000, height: 6000 }
  const bigRatio = pdf.pdfPixelRatio(pdf.pdfPageSize({ size: 'custom' }, big), big)
  const px = pdf.pdfPixelSize(big, bigRatio)
  assert.ok(px.width * px.height <= pdf.PDF_MAX_PIXELS * 1.001)
  const standard = pdf.pdfPixelSize({ width: 2500, height: 1500 }, pdf.pdfPixelRatio({ width: 842, height: 505.2 }, { width: 2500, height: 1500 }))
  assert.ok(standard.width * standard.height <= pdf.PDF_MAX_PIXELS)
})

test('the PDF file name is the diagram title', () => {
  assert.equal(exp.exportFileName('My design', 'pdf'), 'My-design.pdf')
})

test('the export dialog offers PDF (pages) on desktop and tablet and it draws the whole sheet page by page', () => {
  assert.equal((filePanel.match(/onClick=\{props\.onExportPagesPdf\}/g) ?? []).length, 2)
  assert.match(filePanel, /PDF \(pages\)/)
  assert.match(app, /onExportPagesPdf=\{\(\) => \{ const only = exportPagesIndices\(\); if \(only === null\) return; void exportPagesPdf\(only\)/)
  assert.match(docs, /fullSheet: true, transparent/)
  assert.match(docs, /window\.setTimeout\(resolve, 0\)/)
  assert.match(docs, /pdfPageSize\(page, sheet\)/)
})

test('thumbnails and the page overview use the sheet of the diagram they draw (the open one), and a page-size change refreshes the picture', () => {
  assert.match(docs, /const sheet = currentSheet\(\)/)
  assert.match(docs, /size: page\.size, orient: page\.orient, width: page\.width, height: page\.height/)
})

test('tablet navigator has Fit page next to Fit drawing', () => {
  assert.match(app, /onClick=\{fitDrawingView\}>Fit drawing<\/button>\s*<button type="button" onClick=\{fitPageView\}>Fit page<\/button>/)
})
