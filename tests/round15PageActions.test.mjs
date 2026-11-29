import assert from 'node:assert/strict'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const appSource = await readAppSource()
const pages = await loadModule('pages.ts')
const rename = await loadModule('inlineRename.ts')
const stack = await loadModule('pageStack.ts')

test('#375 insertPageAt(current) puts a new page in front and the old page moves one number up', () => {
  const list = ['a', 'b', 'c']
  assert.deepEqual(pages.insertPageAt(list, 1, 'new'), ['a', 'new', 'b', 'c'])
  assert.deepEqual(pages.insertPageAt(list, 0, 'new'), ['new', 'a', 'b', 'c'])
  const full = Array.from({ length: pages.MAX_PAGES }, (_, i) => i)
  assert.equal(pages.insertPageAt(full, 3, 'x').length, pages.MAX_PAGES)
})

test('#375 insert page before is wired: palette entry, overview button, desktop chip menu, limit rule', () => {
  assert.match(appSource, /const insertPageBefore = \(\) => \{[\s\S]*?insertPageAt\(pagesRef\.current, at, \{ items: \[\], history: null \}\)[\s\S]*?showPageSlot\(at\)/)
  assert.match(appSource, /id: 'page:insertBefore', label: 'Insert page before this one', group: 'Pages'/)
  assert.match(appSource, /onInsertBefore=\{inputMode === 'desktop' \? insertPageBefore : undefined\}/)
  assert.match(appSource, /canInsertBefore=\{canAddPage\(pageCount\) && hasInk\}/)
  assert.match(appSource, /Insert page before this one<\/button>/)
  assert.match(appSource, /className="page-overview-insert"/)
})

test('#376 go-to-page rows exist for every page with number and name searchable', () => {
  const rows = pages.goToPageRows(['', 'API', ''])
  assert.deepEqual(rows.map((row) => row.label), ['Go to page 1', 'Go to page 2 · API', 'Go to page 3'])
  assert.deepEqual(rows.map((row) => row.index), [0, 1, 2])
  assert.match(rows[1].keywords, /go page jump/)
  assert.match(rows[1].keywords, /\b2\b/)
  assert.match(rows[1].keywords, /API/)
  assert.equal(pages.goToPageRows([]).length, 0)
  assert.match(appSource, /goToPageRows\(pagesRef\.current\.map[\s\S]*?run: \(\) => goToPage\(row\.index\)/)
})

test('#377 right-click on another page in scroll layout switches to it before the menu opens', () => {
  const handler = appSource.slice(appSource.indexOf('const onCanvasContextMenu'), appSource.indexOf('const runContextMenuAction'))
  assert.match(handler, /scrollLayoutOn\(\)/)
  assert.match(handler, /pageIndexAtY\(/)
  assert.match(handler, /switchStackPage\(pressedPage, false\)/)
  assert.ok(handler.indexOf('switchStackPage') < handler.indexOf('hitTarget('), 'the page switches before the hit test')
  assert.match(handler, /pointerType === 'touch' \|\| native\.pointerType === 'pen'\) return/)
})

test('#382 page label and lane header hit tests', () => {
  const stride = 2000
  const names = { 1: 'API' }
  const nameOf = (i) => names[i]
  const active = 1
  // Page 1 (active) label sits just above its sheet at y 0; page 2's above y=stride.
  assert.equal(rename.pageLabelAt({ x: 40, y: -30 }, active, 3, stride, nameOf), 1)
  assert.equal(rename.pageLabelAt({ x: 40, y: stride - 30 }, active, 3, stride, nameOf), 2)
  assert.equal(rename.pageLabelAt({ x: 40, y: -stride - 30 }, active, 3, stride, nameOf), 0)
  assert.equal(rename.pageLabelAt({ x: 40, y: 300 }, active, 3, stride, nameOf), null, 'inside the sheet is not the label')
  assert.equal(rename.pageLabelAt({ x: 5000, y: -30 }, active, 3, stride, nameOf), null)
  assert.equal(stack.pageBreakLabel(1, 'API'), 'Page 2 · API')
})

test('#382 lane header hit test and names update', () => {
  const lanes = { count: 3, names: ['A', 'B'] }
  const rects = (await_lanes).laneRects(lanes, 2500, 1500, 1500, 2500)
  const header = rects[1].header
  const inHeader = { x: header.x + header.width / 2, y: header.y + header.height / 2 }
  assert.equal(rename.laneHeaderAt(lanes, 2500, 1500, 1500, 2500, inHeader), rects[1].index)
  const body = rects[1].body
  assert.equal(rename.laneHeaderAt(lanes, 2500, 1500, 1500, 2500, { x: body.x + body.width / 2, y: body.y + body.height / 2 }), null)
  const names = rename.laneNamesWith(lanes, 2, 'C')
  assert.equal(names.length, 8)
  assert.deepEqual(names.slice(0, 3), ['A', 'B', 'C'])
  assert.deepEqual(rename.laneNamesWith(undefined, 0, 'X').slice(0, 2), ['X', ''])
})

test('#382 inline rename is desktop-mouse only and saves through the existing paths', () => {
  const handler = appSource.slice(appSource.indexOf('const onCanvasDoubleClick'), appSource.indexOf('const closeContextMenu'))
  assert.match(handler, /inputModeRef\.current !== 'desktop' \|\| lastPointerTypeRef\.current !== 'mouse'/)
  assert.match(handler, /pageLabelAt\(/)
  assert.match(handler, /laneHeaderAt\(/)
  assert.match(appSource, /renamePage\(inlineRename\.index, raw\)/)
  assert.match(appSource, /updateLanes\(\{ names: laneNamesWith\(pageLanesRef\.current, inlineRename\.index, raw\) \}\)/)
  assert.match(appSource, /\{inlineRename && inputMode === 'desktop' && \(/)
  assert.match(appSource, /maxLength=\{inlineRename\.kind === 'lane' \? LANE_NAME_MAX_LENGTH : MAX_PAGE_NAME_LENGTH\}/)
  // The labels stay under the canvas and never take pen input.
  assert.doesNotMatch(appSource, /className="page-break-label"[^>]*onDoubleClick/)
})

const await_lanes = await loadModule('canvasLanes.ts')
