import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { readAppSource } from './helpers/appSource.mjs'

const app = await readAppSource()
const docs = readFileSync(new URL('../src/app/useDocuments.ts', import.meta.url), 'utf8')
const panel = readFileSync(new URL('../src/FilePanel.tsx', import.meta.url), 'utf8')

test('a new notebook starter opens fit to the page width with the top of page 1 in view; plain new diagrams keep the default view', () => {
  assert.match(docs, /applyDocument\(null, blankDocument\(template, options, starter\), starter !== undefined\)/)
  assert.match(docs, /const applyDocument = \(id: string \| null, loaded: InkPadDocument, atPageTop = false\)/)
  assert.match(docs, /loadDocument\(loaded, id \? readLastPage\(id\) : 0, atPageTop\)/)
  assert.match(app, /loadDocument: \(loaded, startPage, atPageTop\) =>/)
  assert.match(app, /if \(atPageTop\) openAtPageTop\(\)\s+else openAtDefaultView\(\)/)
  const fn = app.slice(app.indexOf('const openAtPageTop'), app.indexOf('const fitDrawingView'))
  assert.match(fn, /fitWidthViewport\(\{ scale: 1, offsetX: 0, offsetY: 0 \}/)
  // other loads never pass the flag
  assert.doesNotMatch(docs, /applyDocument\((id|null), (stored|fresher|result\.document|blankDocument\(\))\s*,\s*true/)
})

test('backup reminder counts the open diagram when the library list is not loaded', () => {
  assert.match(docs, /diagramCount: Math\.max\(library\.length, currentDocId \|\| hasAnyItems\(\) \? 1 : 0\)/)
  assert.match(docs, /\[snoozeTick, backupTick, storage\.kind, library\.length, currentDocId, saveStatus\]/)
})

test('multi-page exports stay enabled when only another page has content', () => {
  assert.match(app, /canExportPages=\{hasInk \|\| pagesRef\.current\.some\(\(slot, index\) => index !== pageIndex && slot\.items\.length > 0\)\}/)
  assert.match(panel, /canExportPages: boolean/)
  const pagesTiles = panel.match(/disabled=\{!props\.canExportPages[^}]*\}/g) ?? []
  assert.equal(pagesTiles.length, 6) // PDF, PNG each, PNG all, in both layouts
  assert.doesNotMatch(panel, /disabled=\{!props\.canExport( \|\| props\.pagesPngBusy)?\} onClick=\{(props\.onExportPagesPdf|\(\) => props\.onExportPagesPng|\(\) => props\.onExportAllPagesPng)/)
  assert.match(panel, /disabled=\{!props\.canExport\} onClick=\{\(\) => props\.onExportPng\(pngScale\)\}/)
  // the export functions check the whole diagram, not the current page
  const pdf = docs.slice(docs.indexOf('const exportPagesPdf'), docs.indexOf('const exportPagesPdf') + 300)
  assert.match(pdf, /!hasAnyItems\(\)/)
})
