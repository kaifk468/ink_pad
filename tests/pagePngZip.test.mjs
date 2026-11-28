import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const mod = await loadModule('pagePngZip.ts')
const zip = await loadModule('zipStore.ts')
const app = await readAppSource()
const docs = readFileSync(new URL('../src/app/useDocuments.ts', import.meta.url), 'utf8')
const filePanel = readFileSync(new URL('../src/FilePanel.tsx', import.meta.url), 'utf8')

test('page picture names are 1-based and the zip is named after the diagram', () => {
  assert.equal(mod.pagePngEntryName(0), 'page-1.png')
  assert.equal(mod.pagePngEntryName(11), 'page-12.png')
  assert.equal(mod.pagesZipFileName('My design'), 'My-design-pages.zip')
  assert.ok(mod.pagesZipFileName('').endsWith('-pages.zip'))
})

test('zip entries keep page numbers when blank pages are skipped and read back intact', async () => {
  const entries = mod.pagePngZipEntries([{ pageIndex: 0, png: new Uint8Array([1, 2]) }, { pageIndex: 2, png: new Uint8Array([3]) }])
  assert.deepEqual(entries.map((e) => e.name), ['page-1.png', 'page-3.png'])
  const opened = zip.openZip(zip.writeZip(entries))
  assert.ok(opened.has('page-1.png') && opened.has('page-3.png') && !opened.has('page-2.png'))
  assert.deepEqual([...(await opened.read('page-1.png'))], [1, 2])
})

test('progress text counts pages', () => {
  assert.equal(mod.pagePngProgressText(0, 3), 'Rendering page 1 of 3…')
  assert.equal(mod.pagePngProgressText(5, 3), 'Rendering page 3 of 3…')
})

test('PNG (each page) is wired: dialog tile, export that yields between pages, honours scale and transparent', () => {
  assert.match(filePanel, /PNG \(each page\)/)
  assert.match(filePanel, /onExportPagesPng\(pngScale\)/)
  assert.match(docs, /exportPagesPng = async \(scale: 1 \| 2\)/)
  assert.match(docs, /getImageExport\(index, \{ transparent/)
  assert.match(docs, /setTimeout\(resolve, 0\)/)
  assert.match(docs, /writeZip\(pagePngZipEntries/)
  assert.match(app, /onExportPagesPng=\{/)
})
