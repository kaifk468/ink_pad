import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const app = await readAppSource()
const overview = readFileSync(new URL('../src/app/PageOverview.tsx', import.meta.url), 'utf8')
const docs = readFileSync(new URL('../src/app/useDocuments.ts', import.meta.url), 'utf8')
const pdf = await loadModule('pagePdf.ts')
const tall = await loadModule('pagesTallPng.ts')

test('overview page name box renames on unmount only when it was typed in', () => {
  assert.match(overview, /const dirtyRef = useRef\(false\)/)
  assert.match(overview, /useEffect\(\(\) => \(\) => \{ if \(!skipRef\.current && dirtyRef\.current\) renameRef\.current\(index, draftRef\.current\) \}/)
  assert.match(overview, /onChange=\{\(event\) => typed\(event\.target\.value\)\}/)
  assert.match(overview, /const typed = \(value: string\) => \{ dirtyRef\.current = true/)
  assert.match(overview, /onBlur=\{\(\) => \{ dirtyRef\.current = false;/)
  assert.match(overview, /skipRef\.current = true; dirtyRef\.current = false;/)
  assert.doesNotMatch(overview, /useEffect\(\(\) => \(\) => \{ if \(!skipRef\.current\) renameRef/)
})

test('context-menu page switch finishes spring-back and pins the page like a left press', () => {
  const handler = app.slice(app.indexOf('const onCanvasContextMenu'), app.indexOf('const runContextMenuAction'))
  assert.match(handler, /finishSpringBackNow\(\)[\s\S]*?pageIndexAtY[\s\S]*?switchStackPage\(pressedPage, false\)[\s\S]*?stackRetryRef\.current = null[\s\S]*?pinnedStackPageRef\.current = pageIndexRef\.current/)
})

test('tall PNG cap is under the iOS canvas limit and the export retries, releases and fills gaps', () => {
  assert.equal(tall.TALL_PNG_MAX_PIXELS, 16_000_000)
  assert.equal(tall.TALL_PNG_MAX_SIDE, 16384)
  const layout = tall.tallPngLayout({ width: 1600, height: 1000 }, 30, 100, 2)
  assert.ok(layout.width * layout.height <= 16_000_000 && layout.height <= 16384)
  const fn = docs.slice(docs.indexOf('const exportAllPagesPng'), docs.indexOf('const copyPngToClipboard'))
  assert.match(fn, /await persistNow\(\)[\s\S]*?document\.createElement\('canvas'\)/)
  assert.match(fn, /drawAll\(first\.ratio \/ 2\)/)
  assert.match(fn, /finally \{\s*canvas\.width = 1[\s\S]*?canvas\.height = 1/)
  assert.match(fn, /gapFill = transparent \? null/)
  assert.match(fn, /ctx\.fillRect\(0, 0, layout\.width, layout\.height\)/)
})

test('PDF footer title drops XML-invalid control characters', () => {
  assert.equal(pdf.pdfFooterTitle('a\u0000b\u0008c\u000Bd\u001Fe￾f￿'), 'abcdef')
  assert.equal(pdf.pdfFooterTitle('Tab\there'), 'Tab here')
})

test('add / insert / duplicate page commit the code editor and dismiss the move undo bar', () => {
  for (const name of ['addPage', 'insertPageBefore', 'duplicatePage']) {
    const start = app.indexOf(`const ${name} = () => {`)
    const body = app.slice(start, start + 700)
    assert.match(body, /if \(codeEditorRef\.current\) commitCodeEditor\(\)\s*dismissDeletedPage\(\)\s*dismissMoveUndo\(\)/, name)
  }
})

test('inline rename field is cleared on document load and viewport change', () => {
  assert.match(app, /loadDocument: \(loaded, startPage, atPageTop\) => \{\s*resetInteractionState\(\)\s*setInlineRename\(null\)/)
  assert.match(app, /const applyViewport = \(viewport: Viewport, gesture = false, skipRender = false\) => \{\s*pinnedStackPageRef\.current = null\s*setInlineRename\(null\)/)
})

test('backup reminder is memoised on its ticks, storage kind and library size', () => {
  assert.match(docs, /backupReminderNotice = useMemo\([\s\S]*?\[snoozeTick, backupTick, storage\.kind, library\.length, currentDocId, saveStatus\]/)
})
