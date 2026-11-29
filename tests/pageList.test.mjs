import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'

const { pageListText } = await loadModule('pageList.ts')
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')

test('pageListText: one numbered line per page, unnamed pages as "Page n"', () => {
  assert.equal(pageListText(['Contents', 'Requirements', ''], 3), '1. Contents\n2. Requirements\n3. Page 3')
})

test('pageListText: one page, short or missing names, long names kept on one line', () => {
  assert.equal(pageListText([], 1), '1. Page 1')
  assert.equal(pageListText(['A'], 3), '1. A\n2. Page 2\n3. Page 3')
  assert.equal(pageListText(['  Deep\n dive  '], 1), '1. Deep dive')
  assert.equal(pageListText([undefined, 'B'], 2), '1. Page 1\n2. B')
})

test('wiring: palette command, both Page menus, one text item through the shared insert path', async () => {
  const app = await read('App.tsx')
  assert.match(app, /id: 'page:list', label: 'Insert page list'/)
  assert.match(app, /onInsertPageList=\{insertPageList\}/)
  const fn = app.slice(app.indexOf('const insertPageList'), app.indexOf('// Ctrl+Arrow with one plain'))
  assert.match(fn, /createTextObject\(1, 0, 0, pageListText\(names, names\.length\), color, textSize/)
  assert.match(fn, /insertTemplateItems\(\[label\], null, false\)/)
  assert.match(await read('app/TopLeftBar.tsx'), /Insert page list/)
  assert.match(await read('app/DesktopMenuSheet.tsx'), /id: 'page-list', section: 'Page'/)
})
