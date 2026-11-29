import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const pdf = await loadModule('pagePdf.ts')
const exp = await loadModule('exportOptions.ts')
const tall = await loadModule('pagesTallPng.ts')
const app = await readAppSource()
const filePanel = readFileSync(new URL('../src/FilePanel.tsx', import.meta.url), 'utf8')
const docs = readFileSync(new URL('../src/app/useDocuments.ts', import.meta.url), 'utf8')

// ---- #378 page numbers in the page PDF
test('footer counter is n / N and the title is trimmed and ellipsised', () => {
  assert.equal(pdf.pdfFooterCounter(0, 5), '1 / 5')
  assert.equal(pdf.pdfFooterCounter(4, 5), '5 / 5')
  assert.equal(pdf.pdfFooterTitle('  My   design \n'), 'My design')
  const long = 'x'.repeat(100)
  const cut = pdf.pdfFooterTitle(long)
  assert.equal(Array.from(cut).length, pdf.PDF_FOOTER_TITLE_MAX)
  assert.ok(cut.endsWith('…'))
})

test('footer ink: board ink on dark boards, mid grey on white', () => {
  assert.equal(pdf.pdfFooterInk('#e6e8eb'), '#e6e8eb')
  assert.equal(pdf.pdfFooterInk(null), pdf.PDF_FOOTER_GREY)
})

test('footer markup sits in the bottom margin, escapes the title and uses the ink', () => {
  const sheet = { width: 1240, height: 1754 }
  const markup = pdf.pdfFooterMarkup(sheet, 1, 3, 'A & B <c>', '#e6e8eb')
  assert.match(markup, />2 \/ 3<\/text>/)
  assert.match(markup, /A &amp; B &lt;c&gt;/)
  assert.match(markup, /fill="#e6e8eb"/)
  const ys = [...markup.matchAll(/ y="(\d+)"/g)].map((m) => Number(m[1]))
  assert.ok(ys.length === 2 && ys.every((y) => y > sheet.height - 40 && y < sheet.height))
  assert.doesNotMatch(pdf.pdfFooterMarkup(sheet, 0, 1, '   ', '#000'), /text-anchor="start"/)
})

test('withPdfFooter: off (empty markup) leaves the picture byte-identical; on inserts before the closing tag', () => {
  const svg = '<svg width="10" height="10" viewBox="0 0 10 10"><rect/></svg>'
  assert.equal(pdf.withPdfFooter(svg, ''), svg)
  const withFooter = pdf.withPdfFooter(svg, '<g>F</g>')
  assert.equal(withFooter, '<svg width="10" height="10" viewBox="0 0 10 10"><rect/><g>F</g></svg>')
  assert.equal(pdf.withPdfFooter('no svg', '<g/>'), 'no svg')
})

test('page numbers choice is remembered, off by default, and storage failures are harmless', () => {
  const store = new Map()
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  assert.equal(exp.readPdfPageNumbers(storage), false)
  exp.writePdfPageNumbers(storage, true)
  assert.equal(exp.readPdfPageNumbers(storage), true)
  exp.writePdfPageNumbers(storage, false)
  assert.equal(exp.readPdfPageNumbers(storage), false)
  const broken = { getItem() { throw new Error('x') }, setItem() { throw new Error('x') } }
  assert.equal(exp.readPdfPageNumbers(broken), false)
  assert.doesNotThrow(() => exp.writePdfPageNumbers(broken, true))
  assert.equal(exp.readPdfPageNumbers(null), false)
})

test('page numbers wiring: switch in both dialogs, footer only when on, existing PDF path untouched', () => {
  assert.match(filePanel, /onPdfPageNumbersChange\(event\.target\.checked\)/)
  assert.equal((filePanel.match(/onPdfPageNumbersChange\(event\.target\.checked\)/g) ?? []).length, 2)
  assert.match(docs, /const footerOn = pdfPageNumbersRef\.current/)
  assert.match(docs, /footerOn \? withPdfFooter\(exported\.svg, pdfFooterMarkup\(/)
  assert.match(docs, /svgToImageBlob\(svg, sheet\.width, sheet\.height, ratio, 'image\/jpeg', EXPORT_JPEG_QUALITY\)/)
  assert.match(app, /onPdfPageNumbersChange=\{setPdfPageNumbers\}/)
})

// ---- #379 all pages in one PNG
test('tall PNG file name', () => {
  assert.equal(tall.tallPngFileName('My design'), 'My-design-all-pages.png')
})

test('gap is the scroll layout gap (10% of the sheet height plus 48)', () => {
  assert.ok(Math.abs(tall.tallPngGap({ width: 1240, height: 1754 }) - (1754 * 0.1 + 48)) < 1e-6)
})

test('layout stacks every page with the gap and no scaling when it fits', () => {
  const l = tall.tallPngLayout({ width: 1000, height: 1400 }, 3, 100, 1)
  assert.equal(l.scaled, false)
  assert.equal(l.ratio, 1)
  assert.deepEqual(l.tops, [0, 1500, 3000])
  assert.equal(l.width, 1000)
  assert.equal(l.height, 3 * 1400 + 2 * 100)
  const l2 = tall.tallPngLayout({ width: 1000, height: 1400 }, 2, 100, 2)
  assert.equal(l2.scaled, false)
  assert.deepEqual([l2.width, l2.height, l2.pageHeight], [2000, 5800, 2800])
  assert.deepEqual(l2.tops, [0, 3000])
})

test('layout scales down uniformly past the side cap and the pixel cap', () => {
  const tallStack = tall.tallPngLayout({ width: 1000, height: 1400 }, 12, 100, 2)
  assert.equal(tallStack.scaled, true)
  assert.ok(tallStack.ratio < 2)
  assert.ok(tallStack.height <= tall.TALL_PNG_MAX_SIDE && tallStack.width <= tall.TALL_PNG_MAX_SIDE)
  assert.ok(tallStack.width * tallStack.height <= tall.TALL_PNG_MAX_PIXELS)
  const wide = tall.tallPngLayout({ width: 4000, height: 3000 }, 50, 400, 2)
  assert.equal(wide.scaled, true)
  assert.ok(wide.width * wide.height <= tall.TALL_PNG_MAX_PIXELS)
  assert.ok(wide.height <= tall.TALL_PNG_MAX_SIDE)
  const exactly = tall.tallPngLayout({ width: 1000, height: 1400 }, 10, 100, 1)
  assert.equal(exactly.scaled, false)
})

test('every page is kept: a single page and the page count decide the tops', () => {
  assert.deepEqual(tall.tallPngLayout({ width: 500, height: 700 }, 1, 50, 1).tops, [0])
  assert.equal(tall.tallPngLayout({ width: 500, height: 700 }, 4, 50, 1).tops.length, 4)
})

test('status texts', () => {
  assert.equal(tall.tallPngProgressText(0, 3), 'Drawing page 1 of 3…')
  assert.equal(tall.tallPngToastText(null, true), 'PNG downloaded (scaled to fit)')
  assert.equal(tall.tallPngToastText(null, false), 'PNG downloaded')
  assert.equal(tall.tallPngToastText('boom', true), 'boom')
})

test('all-pages PNG wiring: tile only with 2+ pages, one page drawn at a time into one canvas, existing exports kept', () => {
  assert.equal((filePanel.match(/props\.pageCount >= 2 &&/g) ?? []).length, 4) // the all-pages tile and the Pages field, in both layouts
  assert.match(filePanel, /PNG \(all pages, one image\)/)
  assert.match(filePanel, /scaled to fit/)
  assert.match(docs, /const exportAllPagesPng = async/)
  assert.match(docs, /drawSvgOnto\(ctx, exported\.svg, 0, layout\.tops\[slot\]/)
  assert.match(docs, /fullSheet: true, transparent, items: snapshot\[index\]/)
  assert.match(docs, /tallPngFileName\(docMetaRef\.current\.title\)/)
  assert.match(app, /onExportAllPagesPng=\{\(scale\) => \{ const only = exportPagesIndices\(\); if \(only === null\) return; void exportAllPagesPng\(scale, only\)/)
  assert.match(app, /pageCount=\{pageCount\}/)
  assert.match(docs, /writeZip\(pagePngZipEntries\(rendered\)\)/)
  assert.match(app, /onExportPagesPng=\{\(scale\) => \{ const only = exportPagesIndices\(\); if \(only === null\) return; void exportPagesPng\(scale, only\)/)
})
