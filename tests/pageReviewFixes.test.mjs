import assert from 'node:assert/strict'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const ps = await loadModule('pageSize.ts')
const view = await loadModule('viewport.ts')
const tpl = await loadModule('pageTemplates.ts')
const lanes = await loadModule('canvasLanes.ts')
const fit = await loadModule('laneFit.ts')
const exp = await loadModule('sheetExport.ts')
const app = await readAppSource()
const docs = await (await import('node:fs/promises')).readFile(new URL('../src/app/useDocuments.ts', import.meta.url), 'utf8')

const box = (x, y, width, height, id = 1) => ({ kind: 'rectangle', id, x, y, width, height, color: '#000', strokeWidth: 2, fill: 'none', radius: 0, shape: 'rectangle' })
const stroke = (points, width = 4) => ({ kind: 'stroke', id: 1, points: points.map(([x, y]) => ({ x, y, pressure: 0.5 })), color: '#000', width, erase: false })
const text = (x, y, width = 100, height = 40) => ({ kind: 'text', id: 2, x, y, width, height, text: 'hi', color: '#000', fontSize: 24 })

// 1. Fit whole page.
test('a fixed size can zoom out until the whole sheet is in view; the standard page keeps the cover limit', () => {
  const wanted = { scale: 0.01, offsetX: 0, offsetY: 0 }
  const cases = [
    ['A4 portrait 1920x1080', 1920, 1080, 1754, 1240],
    ['A4 portrait 1440x900', 1440, 900, 1754, 1240],
    ['Slide 4:3 on 16:9', 1920, 1080, 1200, 1600],
    ['Slide 16:9 at 1280x800', 1280, 800, 1080, 1920],
  ]
  for (const [name, vw, vh, h, w] of cases) {
    const clamped = view.clampViewportToSheet(wanted, vw, vh, h, view.DESK_MARGIN_PX, w, true)
    const need = view.getContainScale(vw, vh, { x: 0, y: 0, width: w, height: h })
    assert.ok(clamped.scale <= need + 1e-9, `${name}: zoom reaches the whole-page scale`)
    // Fit the whole sheet and the clamp keeps it as is (no snap back to cover).
    const fitted = view.fitViewportToBounds({ x: 0, y: 0, width: w, height: h }, vw, vh, 24)
    const kept = view.clampViewportToSheet(fitted, vw, vh, h, view.DESK_MARGIN_PX, w, true)
    assert.ok(Math.abs(kept.scale - fitted.scale) < 1e-9, `${name}: fitted view is kept`)
    assert.ok(Math.abs(kept.offsetX - fitted.offsetX) < 1e-6 && Math.abs(kept.offsetY - fitted.offsetY) < 1e-6, `${name}: and centred`)
    const without = view.clampViewportToSheet(fitted, vw, vh, h, view.DESK_MARGIN_PX, w)
    assert.ok(without.scale > fitted.scale, `${name}: without fitWhole it snaps to cover`)
  }
})

test('the default page limit is unchanged and rubber band forwards fitWhole', () => {
  const v = { scale: 0.05, offsetX: 10, offsetY: 10 }
  const a = view.clampViewportToSheet(v, 1920, 1080, 1500, 72, 2500)
  const b = view.clampViewportToSheet(v, 1920, 1080, 1500, 72, 2500, false)
  assert.deepEqual(a, b)
  assert.equal(a.scale, view.getCoverScale(1920, 1080, { x: 0, y: 0, width: 2500, height: 1500 }))
  const band = view.rubberBandViewport(v, 1920, 1080, 1754, 72, 1240, true)
  assert.ok(band.scale < view.getCoverScale(1920, 1080, { x: 0, y: 0, width: 1240, height: 1754 }))
})

test('App uses one helper for fixed-size viewport clamps', () => {
  assert.match(app, /const fitsWholeSheet = \(\) => isFixedPageSize\(pageSpecRef\.current\.size\)/)
  // Round 14: the clamps sit behind one helper (clampView) that picks the sheet or the stack variant; the old call sites call it.
  const calls = app.split('\n').filter((line) => /(clampViewportToSheet|rubberBandViewport|clampViewportToStack|rubberBandViewportStack)\(/.test(line) && !/^import/.test(line))
  assert.equal(calls.length, 4, 'only the helper calls the four clamp functions')
  for (const line of calls) assert.match(line, /fitsWholeSheet\(\)[,)]/, `every viewport clamp passes the helper: ${line.trim()}`)
  assert.equal((app.match(/clampView\(/g) ?? []).length, 7, 'the six old clamp sites and the layout effect go through clampView')
})

// 2. No ratchet.
test('ink clipped to the edge of an A4 workspace never enlarges the sheet', () => {
  const a4 = { width: 1240, height: 1754 }
  const edge = stroke([[100, 100], [1240 * 1.05, 1754 * 1.05]], 8)
  const first = ps.effectiveSheetSize(a4, [[edge]])
  assert.deepEqual({ w: first.width, h: first.height }, { w: 1240, h: 1754 })
  let current = first
  for (let i = 0; i < 5; i += 1) current = ps.effectiveSheetSize(a4, [[edge, stroke([[1302, 1841]], 8)]], current)
  assert.deepEqual({ w: current.width, h: current.height, enlarged: current.enlarged }, { w: 1240, h: 1754, enlarged: false })
})

test('boxes in the margin never ratchet the sheet outward', () => {
  const a4 = { width: 1240, height: 1754 }
  let current = { ...a4 }
  const items = []
  for (let i = 0; i < 6; i += 1) {
    const workspaceRight = current.width * 1.05
    items.push(box(workspaceRight - 100, 100 + i * 150, 100, 100, i + 1)) // clamped to the current workspace
    current = ps.effectiveSheetSize(a4, [items], current)
  }
  assert.equal(current.width, 1240, 'margin placements stay inside the workspace of the chosen size')
  // Content past the workspace (a load) grows, and ordinary edits inside the grown workspace do not creep.
  let grown = ps.effectiveSheetSize(a4, [[box(1400, 0, 100, 100)]])
  assert.equal(grown.width, 1500)
  for (let i = 0; i < 4; i += 1) grown = ps.effectiveSheetSize(a4, [[box(1400, 0, 100, 100), box(grown.width * 1.05 - 100, 200, 100, 100, 2)]], grown)
  assert.equal(grown.width, 1500)
  // Deleting the far content shrinks back to the chosen size.
  assert.equal(ps.effectiveSheetSize(a4, [[box(10, 10, 100, 100)]], grown).width, 1240)
  assert.equal(ps.effectiveSheetSize(a4, [[box(10, 10, 100, 100)]], grown).enlarged, false)
})

test('axisSize: grows only past the current workspace, shrinks toward chosen, never below it', () => {
  assert.equal(ps.axisSize(1240, undefined, 1302), 1240)
  assert.equal(ps.axisSize(1240, undefined, 1303), 1350)
  assert.equal(ps.axisSize(1240, 1350, 1400), 1350)
  assert.equal(ps.axisSize(1240, 1350, 1500), 1500)
  assert.equal(ps.axisSize(1240, 1350, 100), 1240)
  assert.equal(ps.axisSize(1240, 900, 100), 1240, 'a stale smaller current never makes the sheet smaller than chosen')
})

// 3. The standard page keeps content that lies beyond it.
test('the standard page widens for content beyond its workspace and keeps today\'s size otherwise', () => {
  const wide = [[stroke([[10, 10], [3200, 100]], 6)]]
  assert.deepEqual(ps.standardSheetSize(1500, wide), { width: 3200, height: 1500, enlarged: false })
  assert.equal(ps.standardSheetSize(1500, [[stroke([[10, 10], [2625, 1575]], 8), box(2525, 1475, 100, 100)]]).width, 2500, 'ink clipped to the standard workspace changes nothing')
  assert.deepEqual(ps.standardSheetSize(2000, []), { width: 2500, height: 2000, enlarged: false })
  assert.equal(ps.standardSheetSize(3000, [[box(0, 3100, 50, 100)]]).height, 3200)
  assert.equal(ps.standardSheetSize(3000, [[box(0, 3100, 50, 50)]]).height, 3000)
  assert.equal(ps.standardSheetSize(1500, wide, { width: 3200, height: 1500 }).width, 3200)
  assert.equal(ps.standardSheetSize(1500, [[box(0, 0, 10, 10)]], { width: 3200, height: 1500 }).width, 2500, 'removing the far content shrinks back')
})

test('sheetSizeOfDocument keeps far content of a standard diagram reachable', () => {
  const sheet = ps.sheetSizeOfDocument({ page: {}, items: [box(3100, 10, 100, 100)] })
  assert.equal(sheet.width, 3200)
  assert.deepEqual(ps.sheetSizeOfDocument({ page: { sheetHeight: 2000 }, items: [box(2400, 1800, 100, 100)] }), { width: 2500, height: 2000, enlarged: false })
  assert.match(app, /standardSheetSize\(defaultSheetHeightRef\.current, pagesItems, current\)/)
})

// 4. Left / top margin.
test('content in the left / top margin stays inside the workspace of a smaller page', () => {
  const a5 = { width: 874, height: 1240 }
  const sheet = ps.effectiveSheetSize(a5, [[text(-100, -70)]])
  assert.deepEqual(sheet.reach, { left: 100, top: 70 })
  const bounds = view.workspaceBoundsFor(sheet.height, sheet.width, sheet.reach)
  assert.ok(bounds.x <= -100 && bounds.y <= -70)
  assert.equal(bounds.x + bounds.width, sheet.width * 1.05, 'the far side keeps its 5% margin')
  assert.equal(ps.effectiveSheetSize(a5, [[text(-30, -20)]]).reach, undefined, 'inside the normal margin there is no reach')
  assert.deepEqual(view.workspaceBoundsFor(1500, 2500), { x: -125, y: -75, width: 2750, height: 1650 }, 'default unchanged')
  assert.match(app, /workspaceBoundsFor\(next, nextWidth, reach\)/)
})

test('item extents use rotated bounds and connector bend', () => {
  const rotated = { ...box(400, 400, 400, 40), angle: Math.PI / 2 }
  const sheet = ps.effectiveSheetSize({ width: 600, height: 600 }, [[rotated]])
  assert.equal(sheet.height >= 600, true)
  const connector = { kind: 'connector', id: 3, start: { x: 0, y: 0, pressure: 1 }, end: { x: 600, y: 100, pressure: 1 }, strokeColor: '#000', strokeWidth: 2, relationshipType: 'association', reversed: false, routing: 'elbow', bend: 200 }
  assert.equal(ps.effectiveSheetSize({ width: 600, height: 600 }, [[connector]]).width, 800)
})

// 5. Marks follow the chosen width.
test('marks are laid out on the chosen width, not the enlarged sheet', () => {
  assert.match(app, /const sheetFrameWidth = chosenSheetSize\(pageSpec\)\.width/)
  assert.match(app, /sheetFrameRef\.current = \{ width: sheetFrameWidthRef\.current, baseHeight: sheetBaseHeightRef\.current \}/)
  assert.match(app, /sheetFrameRef\.current\.baseHeight, sheetFrameRef\.current\.width\)/, 'lane fit gets the frame width')
  assert.match(app, /laneRects\(pageLanes, sheetWidth, sheetHeight, sheetFrame\.baseHeight, sheetFrame\.width\)/)
  assert.match(app, /sheetFrameRef\.current, sheetWidthRef\.current\)/, 'the minimap overview passes the sheet width')
  assert.match(docs, /frameWidth: sheet\.frameWidth/)
})

test('column lanes split the frame width while row lanes span the sheet', () => {
  const cols = lanes.laneRects({ dir: 'columns', count: 2 }, 1500, 1240, 1240, 1240)
  assert.equal(cols[0].lane.width, 620)
  assert.equal(cols[1].lane.x, 620)
  const rows = lanes.laneRects({ count: 2 }, 1500, 1240, 1240, 1240)
  assert.equal(rows[0].lane.width, 1500)
  assert.equal(lanes.laneRects({ dir: 'columns', count: 2 }, 1500, 1240, 1240)[0].lane.width, 750, 'default frame = sheet width')
  assert.equal(lanes.laneAt({ dir: 'columns', count: 2 }, 1500, 1240, 700, 100, 1240, 1240).slot, 1)
  const hit = fit.laneFitDelta({ x: 10, y: 100, width: 100, height: 100 }, { dir: 'columns', count: 2 }, 1240, 1500, 1240, 1240)
  assert.ok(hit)
})

test('SVG export lays Cornell and lane marks out on the frame width', () => {
  const base = { width: 1500, height: 1240, template: 'cornell', backgroundColor: '#fff', baseHeight: 1240 }
  const svg = exp.buildSheetSvg([], { ...base, frameWidth: 1240 })
  assert.ok(svg.includes(`x="${tpl.cornellCueX({ width: 1240, baseHeight: 1240 })}"`))
  assert.ok(!svg.includes(`x="${tpl.cornellCueX({ width: 1500, baseHeight: 1240 })}"`))
  const same = exp.buildSheetSvg([], base)
  assert.ok(same.includes(`x="${tpl.cornellCueX({ width: 1500, baseHeight: 1240 })}"`), 'no frameWidth = sheet width')
})

test('the overview scale follows the sheet width, not the frame width', () => {
  const calls = []
  const quiet = new Proxy({}, { get: () => () => {}, set: () => true })
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => quiet }) }
  const ctx = {
    save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, fillRect: (...a) => calls.push(a), createPattern: () => ({}),
    set fillStyle(v) {}, set globalAlpha(v) {}, set globalCompositeOperation(v) {},
  }
  const frame = { width: 1240, baseHeight: 1754 }
  tpl.drawPageTemplateOverview(ctx, 'cornell', { x: 0, y: 0, width: 150, height: 212 }, undefined, undefined, frame, 1500)
  const cue = calls.find((a) => a[2] < 5 && a[3] === 212)
  assert.ok(cue, 'cue column line drawn')
  assert.ok(Math.abs(cue[0] - tpl.cornellCueX(frame) * (150 / 1500)) < 1e-9, 'at the frame position scaled by the sheet width')
})

// 6. Page-shaped thumbnails.
test('fixed sizes picture the whole sheet in Library and overview thumbnails', () => {
  assert.match(docs, /isFixedPageSize\(hostRef\.current\.getPage\(\)\.size\) && itemsForExport\(all \?\? \[\], undefined\)\.length > 0 \? \{ fullSheet: true \} : \{\}/)
  assert.match(docs, /getImageExport\(which, fontCss \? \{ \.\.\.base, fontCss \} : base\)/)
})

// 7. Stable spec.
test('stablePageSpec keeps the previous object so opening a default diagram changes nothing', () => {
  assert.equal(ps.stablePageSpec(ps.EMPTY_PAGE_SPEC, { template: 'blank' }), ps.EMPTY_PAGE_SPEC)
  const a4 = ps.stablePageSpec(ps.EMPTY_PAGE_SPEC, { size: 'a4' })
  assert.deepEqual(a4, { size: 'a4' })
  assert.equal(ps.stablePageSpec(a4, { size: 'a4', sheetHeight: 2000 }), a4)
  assert.equal(ps.stablePageSpec(a4, {}), ps.EMPTY_PAGE_SPEC)
  assert.equal(ps.samePageSpec({ size: 'custom', width: 700, height: 800 }, { size: 'custom', width: 700, height: 900 }), false)
  assert.match(app, /useState<PageSpec>\(EMPTY_PAGE_SPEC\)/)
  assert.match(app, /stablePageSpec\(pageSpecRef\.current, loaded\.page\)/)
  assert.match(app, /const stored = stablePageSpec\(pageSpecRef\.current, next\)/)
})

// 8. No-change path returns the ref.
test('setPageSize returns the current enlarged flag from a ref on the no-change path', () => {
  assert.match(app, /if \(samePageSpec\(next, pageSpecRef\.current\)\) return \{ enlarged: sheetEnlargedRef\.current, changed: false \}/)
  assert.match(app, /sheetEnlargedRef\.current = effective\.enlarged/)
})
