import assert from 'node:assert/strict'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const ps = await loadModule('pageSize.ts')
const doc = await loadModule('documentFormat.ts')
const view = await loadModule('viewport.ts')
const tpl = await loadModule('pageTemplates.ts')
const lanes = await loadModule('canvasLanes.ts')
const fit = await loadModule('laneFit.ts')
const ruled = await loadModule('ruledText.ts')
const exp = await loadModule('sheetExport.ts')
const sheetGrowth = await loadModule('sheetGrowth.ts')
const zoom = await loadModule('zoomMenu.ts')
const shortcuts = await loadModule('desktopShortcuts.ts')
const input = await loadModule('desktopInput.ts')
const app = await readAppSource()

const base = { template: 'blank', background: 'white', items: [] }
const NOW = '2026-11-28T00:00:00.000Z'
const roundTrip = (input) => {
  const parsed = doc.parseDocument(JSON.stringify(doc.createDocument(input, NOW)))
  assert.equal(parsed.ok, true)
  return parsed
}
const box = (x, y, width, height, id = 1) => ({ kind: 'rectangle', id, x, y, width, height, color: '#000', strokeWidth: 2, fill: 'none', radius: 0, shape: 'rectangle' })
const stroke = (points, width = 4) => ({ kind: 'stroke', id: 1, points: points.map(([x, y]) => ({ x, y, pressure: 0.5 })), color: '#000', width, erase: false })

test('the size table matches the spec in sheet units', () => {
  assert.deepEqual(ps.pageSizeDims('a4'), { width: 1240, height: 1754 })
  assert.deepEqual(ps.pageSizeDims('a5'), { width: 874, height: 1240 })
  assert.deepEqual(ps.pageSizeDims('letter'), { width: 1275, height: 1650 })
  assert.deepEqual(ps.pageSizeDims('wide'), { width: 3500, height: 2000 })
  assert.deepEqual(ps.pageSizeDims('slide'), { width: 1920, height: 1080 })
  assert.deepEqual(ps.pageSizeDims('slide43'), { width: 1600, height: 1200 })
  assert.deepEqual(ps.pageSizeDims('tall'), { width: 1400, height: 4200 })
  assert.deepEqual(ps.pageSizeDims('a4', 'landscape'), { width: 1754, height: 1240 })
  assert.deepEqual(ps.pageSizeDims('slide', 'portrait'), { width: 1080, height: 1920 })
  assert.deepEqual(ps.pageSizeDims('wide', 'junk'), { width: 3500, height: 2000 }, 'an unknown orientation uses the default')
})

test('custom sizes are limited and rounded to 10', () => {
  assert.deepEqual(ps.pageSizeDims('custom', undefined, { width: 1234, height: 987 }), { width: 1230, height: 990 })
  assert.deepEqual(ps.pageSizeDims('custom', 'landscape', { width: 10, height: 99999 }), { width: 600, height: 6000 }, 'orientation does not swap a custom size')
  assert.deepEqual(ps.pageSizeDims('custom', undefined, { width: 99999, height: 1 }), { width: 5000, height: 600 })
  assert.deepEqual(ps.pageSizeDims('custom'), ps.DEFAULT_CUSTOM_SIZE)
  assert.equal(ps.CUSTOM_WIDTH_MIN, 600)
  assert.equal(ps.CUSTOM_WIDTH_MAX, 5000)
  assert.equal(ps.CUSTOM_HEIGHT_MIN, 600)
  assert.equal(ps.CUSTOM_HEIGHT_MAX, 6000)
})

test('default orientation, specs and labels', () => {
  assert.equal(ps.defaultOrient('a4'), 'portrait')
  assert.equal(ps.defaultOrient('slide'), 'landscape')
  assert.equal(ps.defaultOrient('wide'), 'landscape')
  assert.deepEqual(ps.pageSpecFor('a4', 'portrait'), { size: 'a4' })
  assert.deepEqual(ps.pageSpecFor('a4', 'landscape'), { size: 'a4', orient: 'landscape' })
  assert.deepEqual(ps.pageSpecFor('slide', 'landscape'), { size: 'slide' })
  assert.deepEqual(ps.pageSpecFor('slide', 'portrait'), { size: 'slide', orient: 'portrait' })
  assert.deepEqual(ps.pageSpecFor('custom', 'landscape', { width: 1500, height: 900 }), { size: 'custom', width: 1500, height: 900 })
  assert.deepEqual(ps.pageSpecFor(undefined), {})
  assert.equal(ps.pageSizeLabel('a4', 'portrait'), 'A4 portrait')
  assert.equal(ps.pageSizeLabel('a4', 'landscape'), 'A4 landscape')
  assert.equal(ps.pageSizeLabel('slide'), 'Slide 16:9 landscape')
  assert.equal(ps.pageSizeLabel(undefined), 'Current (2500 × 1500)')
  assert.equal(ps.pageSizeLabel('custom', undefined, { width: 1500, height: 1000 }), 'Custom 1500 × 1000')
  assert.deepEqual(ps.chosenSheetSize({}), { width: 2500, height: 1500 })
  assert.deepEqual(ps.chosenSheetSize({ size: 'from-the-future' }), { width: 2500, height: 1500 }, 'an unknown size draws as the standard page')
  assert.equal(ps.isFixedPageSize('from-the-future'), false)
  assert.equal(ps.isFixedPageSize('a4'), true)
})

test('ink in the workspace margin does not enlarge a fixed sheet, ink beyond it does', () => {
  const chosen = ps.pageSizeDims('a4') // 1240 x 1754, margin 62 / 87.7
  assert.equal(ps.effectiveSheetSize(chosen, [[box(1000, 100, 300, 100)]]).enlarged, false, 'right edge 1300 is inside 1240 + 62')
  assert.equal(ps.effectiveSheetSize(chosen, [[box(100, 1700, 100, 80)]]).enlarged, false, 'bottom 1780 is inside the margin')
  const beyond = ps.effectiveSheetSize(chosen, [[box(1000, 100, 310, 100)]])
  assert.deepEqual(beyond, { width: 1350, height: 1754, enlarged: true }, 'right edge 1310 passes the margin: new size holds the content')
})

test('the sheet is enlarged per axis, rounded up to 50, and never shrinks below the chosen size', () => {
  const chosen = ps.pageSizeDims('a4')
  const inside = ps.effectiveSheetSize(chosen, [[box(100, 100, 400, 300)]])
  assert.deepEqual(inside, { width: 1240, height: 1754, enlarged: false })
  const wide = ps.effectiveSheetSize(chosen, [[box(900, 100, 700, 300)]])
  assert.deepEqual(wide, { width: 1600, height: 1754, enlarged: true })
  const tall = ps.effectiveSheetSize(chosen, [[], [box(100, 1700, 200, 311)]])
  assert.deepEqual(tall, { width: 1240, height: 2050, enlarged: true }, 'content on page 2 counts too')
  const both = ps.effectiveSheetSize(chosen, [[stroke([[10, 10], [2000, 3001]], 4)]])
  assert.equal(both.width, 2000, 'ink points count, not the pen half-width, so ink clipped to the edge never enlarges')
  assert.equal(both.height, 3050)
  assert.equal(both.enlarged, true)
  assert.deepEqual(ps.effectiveSheetSize(chosen, []), { width: 1240, height: 1754, enlarged: false })
  assert.ok(sheetGrowth.itemRight(box(10, 10, 90, 20)) === 100)
})

test('sheetSizeOfDocument derives a stored diagram sheet from its fields', () => {
  assert.deepEqual(ps.sheetSizeOfDocument({ page: {}, items: [] }), { width: 2500, height: 1500, enlarged: false })
  assert.deepEqual(ps.sheetSizeOfDocument({ page: { sheetHeight: 2500 }, items: [] }), { width: 2500, height: 2500, enlarged: false })
  assert.deepEqual(ps.sheetSizeOfDocument({ page: { size: 'a4' }, items: [] }), { width: 1240, height: 1754, enlarged: false })
  assert.deepEqual(ps.sheetSizeOfDocument({ page: { size: 'slide', orient: 'portrait' }, items: [], pages: [{ items: [box(0, 0, 1500, 100)] }] }), { width: 1500, height: 1920, enlarged: true })
  assert.deepEqual(ps.sheetSizeOfDocument({ page: { size: 'custom', width: 700, height: 800 }, items: [] }), { width: 700, height: 800, enlarged: false })
})

// ---- saved format -------------------------------------------------------------------------------------------------

test('old files without a page size load and re-save byte-identical', () => {
  const text = doc.stringifyDocument(doc.createDocument({ ...base, sheetHeight: 2500, canvas: 'cornell' }, NOW))
  const parsed = doc.parseDocument(text)
  assert.equal(parsed.ok, true)
  for (const key of ['size', 'orient', 'width', 'height']) assert.equal(key in parsed.document.page, false, key)
  assert.equal(doc.isLossyParse(parsed.document), false)
  const again = doc.stringifyDocument(doc.createDocument({ ...base, sheetHeight: parsed.document.page.sheetHeight, canvas: parsed.document.page.canvas, ...ps.pageSpecOf(parsed.document.page) }, NOW))
  assert.equal(again, text)
})

test('every size round-trips, and orient / width / height are written only when they apply', () => {
  for (const size of ['a4', 'a5', 'letter', 'wide', 'slide', 'slide43', 'tall']) {
    const parsed = roundTrip({ ...base, size })
    assert.equal(parsed.document.page.size, size)
    assert.equal('orient' in parsed.document.page, false)
    assert.equal('width' in parsed.document.page, false)
    assert.equal(doc.isLossyParse(parsed.document), false)
    const rotated = roundTrip({ ...base, size, orient: size === 'slide' ? 'portrait' : 'landscape' })
    assert.equal(rotated.document.page.orient, size === 'slide' ? 'portrait' : 'landscape')
    assert.equal(doc.isLossyParse(rotated.document), false)
  }
  const custom = roundTrip({ ...base, size: 'custom', width: 1500, height: 900 })
  assert.deepEqual([custom.document.page.size, custom.document.page.width, custom.document.page.height], ['custom', 1500, 900])
  assert.equal(doc.isLossyParse(custom.document), false)
  const stray = doc.createDocument({ ...base, size: 'a4', width: 1500, height: 900 }, NOW)
  assert.equal('width' in stray.page, false, 'width / height only go with custom')
})

test('unknown size and orient words are kept; invalid values make the parse lossy', () => {
  const future = roundTrip({ ...base, size: 'poster', orient: 'diagonal' })
  assert.equal(future.document.page.size, 'poster')
  assert.equal(future.document.page.orient, 'diagonal')
  assert.equal(doc.isLossyParse(future.document), false)
  const parse = (page) => doc.parseDocument(JSON.stringify({ format: 'inkpad', version: 1, title: 't', createdAt: NOW, updatedAt: NOW, page: { template: 'blank', background: 'white', ...page }, items: [] }))
  const text = JSON.stringify(doc.createDocument(base, NOW))
  const format = JSON.parse(text).format
  const parseFmt = (page) => doc.parseDocument(JSON.stringify({ format, version: 1, title: 't', createdAt: NOW, updatedAt: NOW, page: { template: 'blank', background: 'white', ...page }, items: [] }))
  assert.ok(parse)
  const badWord = parseFmt({ size: 'A 4!' })
  assert.equal(badWord.ok, true)
  assert.equal('size' in badWord.document.page, false)
  assert.equal(doc.isLossyParse(badWord.document), true)
  const badNumber = parseFmt({ size: 'custom', width: 'wide', height: 900 })
  assert.equal('width' in badNumber.document.page, false)
  assert.equal(badNumber.document.page.height, 900)
  assert.equal(doc.isLossyParse(badNumber.document), true)
  const clamped = parseFmt({ size: 'custom', width: 99999, height: 12 })
  assert.deepEqual([clamped.document.page.width, clamped.document.page.height], [5000, 600])
  assert.equal(doc.isLossyParse(clamped.document), true)
  const rounded = parseFmt({ size: 'custom', width: 1234, height: 900 })
  assert.equal(rounded.document.page.width, 1230)
  assert.equal(doc.isLossyParse(rounded.document), true)
  const strayWidth = parseFmt({ size: 'a4', width: 1500 })
  assert.equal('width' in strayWidth.document.page, false)
  assert.equal(doc.isLossyParse(strayWidth.document), true)
})

test('the signature notices a page size change so it autosaves', () => {
  const sig = (extra = {}) => ({ title: 't', template: 'blank', background: 'white', items: [], ...extra })
  assert.equal(doc.sameSignature(sig(), sig()), true)
  assert.equal(doc.sameSignature(sig(), sig({ size: 'a4' })), false)
  assert.equal(doc.sameSignature(sig({ size: 'a4' }), sig({ size: 'a4', orient: 'landscape' })), false)
  assert.equal(doc.sameSignature(sig({ size: 'custom', width: 1000, height: 900 }), sig({ size: 'custom', width: 1000, height: 1000 })), false)
  assert.equal(doc.sameSignature(sig({ size: 'a4' }), sig({ size: 'a4' })), true)
  assert.equal(doc.sameSignature(sig({ size: 'a4', width: 700 }), sig({ size: 'a4' })), true, 'a stray width is not a change')
})

test('the custom limits in documentFormat match pageSize', () => {
  const clamp = (width, height) => doc.createDocument({ ...base, size: 'custom', width, height }, NOW).page
  assert.deepEqual([clamp(1, 1).width, clamp(1, 1).height], [ps.CUSTOM_WIDTH_MIN, ps.CUSTOM_HEIGHT_MIN])
  assert.deepEqual([clamp(1e6, 1e6).width, clamp(1e6, 1e6).height], [ps.CUSTOM_WIDTH_MAX, ps.CUSTOM_HEIGHT_MAX])
})

// ---- viewport -----------------------------------------------------------------------------------------------------

test('viewport helpers take a sheet width and keep the old defaults', () => {
  assert.deepEqual(view.sheetBoundsFor(1500), { x: 0, y: 0, width: 2500, height: 1500 })
  assert.deepEqual(view.sheetBoundsFor(1754, 1240), { x: 0, y: 0, width: 1240, height: 1754 })
  assert.deepEqual(view.workspaceBoundsFor(1500), view.WORKSPACE_BOUNDS)
  assert.deepEqual(view.workspaceBoundsFor(1754, 1240), { x: -62, y: -87.7, width: 1364, height: 1929.4 })
  const a = view.getPageOverviewGeometry(200, 100)
  const b = view.getPageOverviewGeometry(200, 100, 8, 1500, 2500)
  assert.deepEqual(a, b)
  const narrow = view.getPageOverviewGeometry(200, 300, 8, 1754, 1240)
  assert.ok(narrow.scale > 0 && narrow.scale === Math.min((200 - 16) / 1240, (300 - 16) / 1754))
})

test('clamping and the first view use the page width', () => {
  const clamped = view.clampViewportToSheet({ scale: 0.01, offsetX: 500, offsetY: 500 }, 1000, 800, 1754, 0, 1240)
  assert.ok(clamped.scale >= Math.max(1000 / 1240, 800 / 1754) - 1e-9)
  const initial = view.getInitialViewport(1280, 800, 1754, 1240, true)
  assert.ok(initial.scale >= view.INITIAL_ZOOM)
  // the centre of the screen shows the page's horizontal centre
  assert.ok(Math.abs((1280 / 2 - initial.offsetX) / initial.scale - 620) < 1)
  // the standard page still opens exactly as before
  assert.deepEqual(view.getInitialViewport(1280, 800), view.getInitialViewport(1280, 800, 1500, 2500, false))
  const fixedLandscape = view.getInitialViewport(1280, 800, 1080, 1920, true)
  assert.ok(fixedLandscape.scale >= view.INITIAL_ZOOM)
  const rubber = view.rubberBandViewport({ scale: 1, offsetX: 50, offsetY: 0 }, 1000, 800, 1754, 72, 1240)
  assert.ok(Number.isFinite(rubber.offsetX))
})

// ---- sheet-unit features scale ------------------------------------------------------------------------------------

test('the standard frame keeps Cornell and notebook exactly as before', () => {
  assert.equal(tpl.cornellCueX(), 700)
  assert.equal(tpl.cornellSummaryY(), 1200)
  assert.equal(tpl.notebookMarginX(), 160)
  const a = tpl.getPageTemplateCss('cornell')
  const b = tpl.getPageTemplateCss('cornell', 'standard', tpl.PAGE_MARKS_LIGHT, undefined, { width: 2500, baseHeight: 1500 })
  assert.deepEqual(a, b)
})

test('Cornell on A4 portrait and Slide: cue column at 28% of the width, summary 300 above the page bottom', () => {
  const a4 = { width: 1240, baseHeight: 1754 }
  assert.equal(tpl.cornellCueX(a4), Math.round(1240 * 0.28))
  assert.equal(tpl.cornellSummaryY(a4), 1454)
  const css = tpl.getPageTemplateCss('cornell', 'standard', tpl.PAGE_MARKS_LIGHT, undefined, a4)
  assert.match(css.backgroundImage, new RegExp(`transparent ${tpl.cornellCueX(a4)}px`))
  assert.match(css.backgroundImage, /transparent 1454px/)
  assert.doesNotMatch(css.backgroundImage, /1200px/)
  const slide = { width: 1920, baseHeight: 1080 }
  assert.equal(tpl.cornellCueX(slide), 538)
  assert.equal(tpl.cornellSummaryY(slide), 780)
  const slideCss = tpl.getPageTemplateCss('cornell', 'standard', tpl.PAGE_MARKS_LIGHT, undefined, slide)
  assert.match(slideCss.backgroundImage, /transparent 780px/)
  const svg = exp.buildSheetSvg([], { width: 1240, height: 1754, template: 'cornell', backgroundColor: '#fff', baseHeight: 1754 })
  assert.match(svg, new RegExp(`<rect x="${tpl.cornellCueX(a4)}" y="0"`))
  assert.match(svg, /<rect x="0" y="1454"/)
  const defaultSvg = exp.buildSheetSvg([], { width: 2500, height: 1500, template: 'cornell', backgroundColor: '#fff' })
  assert.match(defaultSvg, /<rect x="700" y="0"/)
  assert.match(defaultSvg, /<rect x="0" y="1200"/)
})

test('the notebook margin stays at 160 but never beyond 15% of a narrow page', () => {
  assert.equal(tpl.notebookMarginX({ width: 1240, baseHeight: 1754 }), 160)
  assert.equal(tpl.notebookMarginX({ width: 874, baseHeight: 1240 }), 131)
  assert.equal(tpl.notebookMarginX({ width: 600, baseHeight: 600 }), 90)
  const css = tpl.getPageTemplateCss('notebook', 'standard', tpl.PAGE_MARKS_LIGHT, undefined, { width: 600, baseHeight: 600 })
  assert.match(css.backgroundImage, /transparent 90px/)
})

test('lanes split the page: rows split the base height, columns split the width', () => {
  const rowsA4 = lanes.laneRects({ count: 3 }, 1240, 1754, 1754)
  assert.equal(rowsA4.length, 3)
  assert.ok(rowsA4.every((rect) => Math.abs(rect.lane.height - 1754 / 3) < 1e-6 && rect.lane.width === 1240))
  const colsSlide = lanes.laneRects({ dir: 'columns', count: 4 }, 1920, 1080, 1080)
  assert.deepEqual(colsSlide.map((rect) => rect.lane.width), [480, 480, 480, 480])
  assert.ok(colsSlide.every((rect) => rect.lane.height === 1080))
  // defaults are unchanged
  assert.equal(lanes.laneRects({}, 2500, 1500).length, 4)
  assert.equal(lanes.laneRects({}, 2500, 1500)[0].lane.height, 375)
  assert.equal(lanes.laneSize({ count: 4 }), 375)
  assert.equal(lanes.laneSize({ count: 4 }, 1240, 1754), 438.5)
  assert.equal(lanes.laneSize({ dir: 'columns', count: 4 }, 1920, 1080), 480)
  const css = tpl.getPageTemplateCss('lanes', 'standard', tpl.PAGE_MARKS_LIGHT, { count: 4 }, { width: 1240, baseHeight: 1754 })
  assert.match(css.backgroundSize, /100% 438\.5px/)
  const cols = tpl.getPageTemplateCss('lanes', 'standard', tpl.PAGE_MARKS_LIGHT, { dir: 'columns', count: 4 }, { width: 1920, baseHeight: 1080 })
  assert.match(cols.backgroundSize, /480px 100%/)
  const svg = exp.buildSheetSvg([], { width: 1240, height: 1754, template: 'lanes', backgroundColor: '#fff', lanes: { count: 2 }, baseHeight: 1754 })
  assert.match(svg, /y="876\.\d*"|y="877/)
})

test('lane fit uses the page width and base height', () => {
  const delta = fit.laneFitDelta({ x: 10, y: 1000, width: 100, height: 50 }, { count: 2 }, 1754, 1240, 1754)
  assert.equal(delta.dx, 180 - 10, 'pushed out of the header column')
  assert.equal(delta.dy, 0)
  const cols = fit.laneFitDelta({ x: 1850, y: 20, width: 60, height: 40 }, { dir: 'columns', count: 4 }, 1080, 1920, 1080)
  assert.equal(cols.dy, 120 - 20, 'pushed below the header band')
})

test('ruled text snaps to the page-relative Cornell summary line', () => {
  const standard = ruled.ruledBaselineY(1100, 24, 32, 'cornell')
  assert.equal(standard, ruled.ruledBaselineY(1100, 24, 32, 'cornell', { width: 2500, baseHeight: 1500 }))
  assert.equal(typeof ruled.ruledBaselineY(1400, 24, 32, 'cornell', { width: 1240, baseHeight: 1754 }), 'number')
})

// ---- fit page and the wiring ------------------------------------------------------------------------------------

test('Shift+3, the zoom menu and the shortcut table carry Fit page', () => {
  assert.deepEqual(input.keyCommand({ key: '#', code: 'Digit3', shiftKey: true, ctrlKey: false, metaKey: false, altKey: false, repeat: false, target: null }, 'desktop'), { kind: 'zoomPage' })
  assert.ok(shortcuts.DESKTOP_SHORTCUTS.some((row) => row.keys === 'Shift+3' && row.group === 'View'))
  const items = zoom.zoomMenuItems({ locked: false, hasSelection: false, desktop: true })
  const row = items.find((item) => item.id === 'zoom:fit-page')
  assert.equal(row.label, 'Fit page')
  assert.equal(row.hint, 'Shift+3')
  assert.deepEqual(row.choice, { kind: 'fitPage' })
  assert.equal(zoom.zoomMenuItems({ locked: true, hasSelection: true, desktop: false }).find((item) => item.id === 'zoom:fit-page').disabled, true)
})

test('App wires the page size: state, refs, loading, saving, bounds, growth, the palette and Fit page', () => {
  assert.match(app, /const \[pageSpec, setPageSpec\] = useState<PageSpec>\(EMPTY_PAGE_SPEC\)/)
  assert.match(app, /const sheetWidthRef = useRef\(sheetWidth\)/)
  assert.match(app, /\.\.\.pageSpecRef\.current \}\),/, 'the host page carries the size fields')
  assert.match(app, /getSheetSize: \(\) => \(\{ width: sheetWidthRef\.current, height: sheetHeightRef\.current/)
  assert.match(app, /const loadedSpec = stablePageSpec\(pageSpecRef\.current, loaded\.page\)/)
  assert.match(app, /sheetBoundsRef\.current = sheetBoundsFor\(next, nextWidth\)/)
  assert.match(app, /workspaceBoundsRef\.current = workspaceBoundsFor\(next, nextWidth, reach\)/)
  assert.match(app, /if \(isFixedPageSize\(pageSpecRef\.current\.size\)\) \{ applyPageSheetSize\(\); return \}/, 'a fixed size never grows')
  assert.match(app, /effectiveSheetSize\(chosen, pagesItems, current\)/)
  assert.match(app, /const setPageSize = \(size: PageSizeWord \| undefined, orient\?: PageOrient, custom\?: \{ width\?: number; height\?: number \}\)/)
  assert.match(app, /label: `Page size: \$\{pageSizeLabel\(undefined\)\}`, group: 'Pages'/)
  assert.match(app, /label: `Page size: \$\{pageSizeLabel\(word, orient\)\}`, group: 'Pages'/)
  assert.match(app, /\[board, pageCanvas, pageSpec, renderAll\]/, 'a size change repaints and autosaves')
  assert.match(app, /const fitPageView = \(\) =>/)
  assert.match(app, /case 'zoomPage': fitPageView\(\)/)
  assert.match(app, /choice\.kind === 'fitPage'/)
  assert.match(app, /id: 'view:fitPage', label: 'Fit page'/)
  assert.match(app, /pageSpecRef\.current\.size === 'slide' \|\| pageSpecRef\.current\.size === 'slide43'/, 'slides fit the whole page')
  assert.match(app, /laneRects\(pageLanes, sheetWidth, sheetHeight, sheetFrame\.baseHeight, sheetFrame\.width\)/)
  assert.match(app, /laneFitDelta\([^)]*sheetWidthRef.current, sheetFrameRef.current.baseHeight, sheetFrameRef.current.width\)/)
  assert.match(app, /drawPageTemplateOverview\([^\n]*pageLanes, sheetFrameRef.current, sheetWidthRef.current\)/)
  assert.match(app, /strokeRect\(sheetBoundsRef\.current\.x \+ 0\.5, sheetBoundsRef\.current\.y \+ 0\.5, sheetWidthRef\.current - 1/)
  assert.doesNotMatch(app, /\bSHEET_WIDTH \*|SHEET_WIDTH - 1|SHEET_WIDTH \/ 2/, 'no fixed sheet width left in the drawing code')
})
