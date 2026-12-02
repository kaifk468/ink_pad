import assert from 'node:assert/strict'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'
import { readFile } from 'node:fs/promises'

const stack = await loadModule('pageStack.ts')
const view = await loadModule('viewport.ts')
const ps = await loadModule('pageSize.ts')
const doc = await loadModule('documentFormat.ts')
const choice = await loadModule('newDiagramChoice.ts')
const picker = await loadModule('pagePicker.ts')
const board = await loadModule('boardStyle.ts')
const app = await readAppSource()
const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), 'utf8')

const NOW = '2026-11-29T00:00:00.000Z'
const base = { template: 'blank', background: 'white', items: [] }
const SHEETS = [
  { name: 'standard', width: 2500, height: 1500 },
  { name: 'grown', width: 2500, height: 3000 },
  ...Object.keys(ps.PAGE_SIZES).flatMap((word) => ['portrait', 'landscape'].map((orient) => ({ name: `${word} ${orient}`, ...ps.pageSizeDims(word, orient) }))),
  { name: 'custom', width: 600, height: 6000 },
]

test('the table covers Tall (4200) and every page size', () => {
  assert.ok(SHEETS.some((sheet) => sheet.height === 4200 || sheet.width === 4200))
  assert.ok(SHEETS.length >= 17)
})

test('stride is the sheet plus both workspace margins plus 48, so neighbour margins never overlap', () => {
  for (const sheet of SHEETS) {
    const workspace = view.workspaceBoundsFor(sheet.height, sheet.width)
    const stride = stack.stackStride(sheet.height, workspace)
    const topMargin = -workspace.y
    const bottomMargin = workspace.y + workspace.height - sheet.height
    assert.equal(stride, sheet.height + topMargin + bottomMargin + 48, sheet.name)
    assert.equal(stride, workspace.height + 48, sheet.name)
    // the bottom of page j's workspace stays 48 above the top of page j+1's workspace
    assert.equal(stride + workspace.y - (workspace.y + workspace.height), 48, sheet.name)
  }
  // content reaching further up (reach) widens the margin and the stride with it
  const reach = view.workspaceBoundsFor(1500, 2500, { top: 400 })
  assert.equal(stack.stackStride(1500, reach), 1500 + 400 + 75 + 48)
})

test('page offsets are relative to the active page', () => {
  assert.equal(stack.pageOffsetY(3, 3, 1800), 0)
  assert.equal(stack.pageOffsetY(5, 3, 1800), 3600)
  assert.equal(stack.pageOffsetY(0, 3, 1800), -5400)
})

test('stackBounds spans first sheet top to last sheet bottom in the active page coordinates', () => {
  for (const sheet of SHEETS) {
    const stride = stack.stackStride(sheet.height, view.workspaceBoundsFor(sheet.height, sheet.width))
    assert.deepEqual(stack.stackBounds(0, 1, sheet.width, sheet.height, stride), { x: 0, y: 0, width: sheet.width, height: sheet.height }, `${sheet.name}: one page = the sheet`)
    const fifty = stack.stackBounds(10, 50, sheet.width, sheet.height, stride)
    assert.equal(fifty.y, -10 * stride)
    assert.equal(fifty.y + fifty.height, 39 * stride + sheet.height)
    assert.equal(fifty.width, sheet.width)
  }
})

test('pageIndexAtY switches in the middle of each gap and clamps to the stack', () => {
  for (const sheet of SHEETS) {
    const stride = stack.stackStride(sheet.height, view.workspaceBoundsFor(sheet.height, sheet.width))
    const gap = stride - sheet.height
    for (const count of [1, 2, 7, 50]) {
      for (const active of [0, Math.floor(count / 2), count - 1]) {
        for (let page = 0; page < count; page += 1) {
          const top = stack.pageOffsetY(page, active, stride)
          assert.equal(stack.pageIndexAtY(top + sheet.height / 2, active, count, sheet.height, stride), page, `${sheet.name} centre of ${page}`)
          assert.equal(stack.pageIndexAtY(top, active, count, sheet.height, stride), page)
          assert.equal(stack.pageIndexAtY(top + sheet.height + gap / 2 - 1, active, count, sheet.height, stride), page, 'just before the gap middle')
          if (page + 1 < count) assert.equal(stack.pageIndexAtY(top + sheet.height + gap / 2, active, count, sheet.height, stride), page + 1, 'the gap middle belongs to the next page')
        }
        assert.equal(stack.pageIndexAtY(-1e9, active, count, sheet.height, stride), 0)
        assert.equal(stack.pageIndexAtY(1e9, active, count, sheet.height, stride), count - 1)
      }
    }
  }
  assert.equal(stack.pageIndexAtY(Number.NaN, 2, 5, 1500, 1800), 2)
})

test('visibleStackPages: culling by workspace band, never the active page', () => {
  const sheet = { width: 2500, height: 1500 }
  const workspace = view.workspaceBoundsFor(sheet.height, sheet.width)
  const stride = stack.stackStride(sheet.height, workspace)
  const rect = (y, height = 800) => ({ x: 0, y, width: 1200, height })
  // view inside the active page far from the bands of its neighbours
  assert.deepEqual(stack.visibleStackPages(rect(400, 400), 3, 7, sheet.height, stride, workspace), [])
  // view at the bottom of page 3 reaching into page 4's workspace band
  const bandTop4 = stride + workspace.y
  assert.deepEqual(stack.visibleStackPages(rect(bandTop4 - 10, 100), 3, 7, sheet.height, stride, workspace), [4])
  assert.deepEqual(stack.visibleStackPages(rect(bandTop4 - 120, 100), 3, 7, sheet.height, stride, workspace), [])
  // the top of page 3: page 2's band ends at -stride + workspace.y + workspace.height
  const bandBottom2 = -stride + workspace.y + workspace.height
  assert.deepEqual(stack.visibleStackPages(rect(bandBottom2 - 50, 100), 3, 7, sheet.height, stride, workspace), [2])
  assert.deepEqual(stack.visibleStackPages(rect(bandBottom2 + 1, 100), 3, 7, sheet.height, stride, workspace), [])
  // a tall view sees several pages and never the active one
  assert.deepEqual(stack.visibleStackPages(rect(-2 * stride, 4 * stride), 3, 7, sheet.height, stride, workspace), [1, 2, 4, 5])
  // outside the horizontal range of the workspace: nothing
  assert.deepEqual(stack.visibleStackPages({ x: 99999, y: 0, width: 10, height: 99999 }, 3, 7, sheet.height, stride, workspace), [])
  // clamped to existing pages
  assert.deepEqual(stack.visibleStackPages(rect(-50 * stride, 100 * stride), 0, 2, sheet.height, stride, workspace), [1])
  assert.deepEqual(stack.visibleStackPages(rect(0, 100), 0, 1, sheet.height, stride, workspace), [])
})

test('visibleStackPages agrees with a brute-force check on every sheet size and a 50-page stack', () => {
  for (const sheet of SHEETS) {
    const workspace = view.workspaceBoundsFor(sheet.height, sheet.width)
    const stride = stack.stackStride(sheet.height, workspace)
    const count = 50
    const active = 20
    for (const y of [-30 * stride, -2.5 * stride, -stride - 100, -1, 0, sheet.height, stride - 5, 2 * stride + 10, 29 * stride]) {
      for (const height of [50, 900, 3 * stride]) {
        const rect = { x: 0, y, width: 800, height }
        const expected = []
        for (let index = 0; index < count; index += 1) {
          if (index === active) continue
          const top = (index - active) * stride + workspace.y
          if (top < y + height && top + workspace.height > y) expected.push(index)
        }
        assert.deepEqual(stack.visibleStackPages(rect, active, count, sheet.height, stride, workspace), expected, `${sheet.name} y=${y} h=${height}`)
      }
    }
  }
})

test('stackSheetPages: within 3 pages of the active one, the active page included', () => {
  assert.deepEqual(stack.stackSheetPages(0, 1), [0])
  assert.deepEqual(stack.stackSheetPages(0, 10), [0, 1, 2, 3])
  assert.deepEqual(stack.stackSheetPages(5, 10), [2, 3, 4, 5, 6, 7, 8])
  assert.deepEqual(stack.stackSheetPages(49, 50), [46, 47, 48, 49])
})

test('switching the active page keeps every point at the same place on screen', () => {
  const stride = 1850
  const viewport = { scale: 1.3, offsetX: -40, offsetY: -2600 }
  for (const [active, target] of [[0, 1], [3, 1], [2, 5], [7, 0]]) {
    const shift = stack.activeSwitchShift(target, active, stride, viewport.scale)
    const next = { ...viewport, offsetY: viewport.offsetY + shift }
    // a point on the target page (target coordinates) is drawn at the same screen y before (offset in active coords) and after
    const local = 321
    const before = viewport.offsetY + viewport.scale * (local + stack.pageOffsetY(target, active, stride))
    const after = next.offsetY + next.scale * (local + stack.pageOffsetY(target, target, stride))
    assert.ok(Math.abs(before - after) < 1e-9, `${active} -> ${target}`)
  }
})

test('page pill and break label text', () => {
  assert.equal(stack.pagePillText(2, 7), 'Page 3 of 7')
  assert.equal(stack.pageBreakLabel(0), 'Page 1')
  assert.equal(stack.pageBreakLabel(3, 'Caching'), 'Page 4 · Caching')
  assert.equal(stack.pageBreakLabel(3, '  '), 'Page 4')
})

test('the page-break label reads on the desk of every board (contrast at least 4.5)', () => {
  const luminance = (hex) => {
    const channel = (value) => { const c = value / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
    const n = parseInt(hex.slice(1), 16)
    return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  }
  const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
  for (const [theme, boardWord] of [['light', undefined], ['dark', 'dark'], ['chalk', 'chalk'], ['chalkblack', 'chalkblack']]) {
    const palette = board.boardPalette(boardWord)
    assert.equal(palette.theme, theme)
    assert.ok(contrast(stack.pageBreakLabelColor(theme), palette.desk) >= 4.5, `${theme}: ${contrast(stack.pageBreakLabelColor(theme), palette.desk)}`)
  }
})

// ---- stack key (cache identity) ------------------------------------------------------------------------------------

test('the page-picture key changes with the pages array, the active page and the neighbour item lists', () => {
  const pages = [{ items: [] }, { items: [] }, { items: [] }]
  const key = (over = {}) => ({ pages, page: 1, indexes: [0, 2], items: [pages[0].items, pages[2].items], ...over })
  assert.equal(stack.sameStackKey(null, null), true)
  assert.equal(stack.sameStackKey(key(), key()), true)
  assert.equal(stack.sameStackKey(null, key()), false, 'layout switched')
  assert.equal(stack.sameStackKey(key(), key({ pages: [...pages] })), false, 'reorder / delete / insert makes a new array')
  assert.equal(stack.sameStackKey(key(), key({ page: 2 })), false)
  assert.equal(stack.sameStackKey(key(), key({ indexes: [0], items: [pages[0].items] })), false)
  assert.equal(stack.sameStackKey(key(), key({ items: [pages[0].items, []] })), false, 'a neighbour was edited')
})

// ---- viewport ------------------------------------------------------------------------------------------------------

test('clampViewportToStack: one page equals the sheet clamp, a stack travels the whole column', () => {
  for (const sheet of SHEETS) {
    const stride = stack.stackStride(sheet.height, view.workspaceBoundsFor(sheet.height, sheet.width))
    for (const [w, h] of [[1280, 800], [800, 1280], [1920, 1080]]) {
      for (const scale of [0.05, 0.5, 1, 1.1, 3]) {
        for (const [ox, oy] of [[-99999, -99999], [99999, 99999], [0, 0], [-300, -700]]) {
          for (const desk of [0, 72]) {
            for (const whole of [false, true]) {
              const one = view.clampViewportToStack({ scale, offsetX: ox, offsetY: oy }, w, h, { top: 0, height: sheet.height }, sheet.height, desk, sheet.width, whole)
              const plain = view.clampViewportToSheet({ scale, offsetX: ox, offsetY: oy }, w, h, sheet.height, desk, sheet.width, whole)
              assert.deepEqual(one, plain, `${sheet.name} ${w}x${h} @${scale}`)
            }
          }
        }
      }
    }
    // a 7-page stack: scrolling to the last page's bottom is allowed, past it is not
    const span = stack.stackBounds(2, 7, sheet.width, sheet.height, stride)
    const tall = { top: span.y, height: span.height }
    const w = 1280
    const h = 800
    const scale = Math.max(1, view.getCoverScale(w, h, { x: 0, y: 0, width: sheet.width, height: sheet.height }))
    const bottom = view.clampViewportToStack({ scale, offsetX: 0, offsetY: -1e9 }, w, h, tall, sheet.height, 0, sheet.width)
    assert.ok(Math.abs(bottom.offsetY + (span.y + span.height) * bottom.scale - h) < 1e-6, `${sheet.name}: bottom of the last page`)
    const top = view.clampViewportToStack({ scale, offsetX: 0, offsetY: 1e9 }, w, h, tall, sheet.height, 0, sheet.width)
    assert.ok(Math.abs(top.offsetY + span.y * top.scale) < 1e-6, `${sheet.name}: top of the first page`)
  }
})

test('zoom limits in the stack are those of one page', () => {
  const sheet = { width: 1240, height: 1754 }
  const tall = { top: -5 * 1900, height: 12 * 1900 }
  const clamped = view.clampViewportToStack({ scale: 0.01, offsetX: 0, offsetY: 0 }, 1280, 800, tall, sheet.height, 72, sheet.width, true)
  const single = view.clampViewportToSheet({ scale: 0.01, offsetX: 0, offsetY: 0 }, 1280, 800, sheet.height, 72, sheet.width, true)
  assert.equal(clamped.scale, single.scale)
  assert.equal(view.clampViewportToStack({ scale: 99, offsetX: 0, offsetY: 0 }, 1280, 800, tall, sheet.height, 72, sheet.width, true).scale, view.MAX_ZOOM)
})

test('rubberBandViewportStack stretches past the stack ends and equals the plain band for one page', () => {
  const sheet = { width: 2500, height: 1500 }
  const one = { top: 0, height: sheet.height }
  const wanted = { scale: 1, offsetX: 0, offsetY: 500 }
  assert.deepEqual(view.rubberBandViewportStack(wanted, 1280, 800, one, sheet.height, 72, sheet.width), view.rubberBandViewport(wanted, 1280, 800, sheet.height, 72, sheet.width))
  const span = { top: -3700, height: 3700 + 1500 }
  const inside = view.rubberBandViewportStack({ scale: 1, offsetX: 0, offsetY: 1800 }, 1280, 800, span, sheet.height, 72, sheet.width)
  assert.equal(inside.offsetY, 1800, 'inside the stack nothing is held back')
  const past = view.rubberBandViewportStack({ scale: 1, offsetX: 0, offsetY: -99999 }, 1280, 800, span, sheet.height, 72, sheet.width)
  const hard = view.clampViewportToStack({ scale: 1, offsetX: 0, offsetY: -99999 }, 1280, 800, span, sheet.height, 72, sheet.width)
  assert.ok(past.offsetY < hard.offsetY && past.offsetY > hard.offsetY - view.RUBBER_BAND_MAX_PX - 1e-6)
})

// ---- saved format --------------------------------------------------------------------------------------------------

const parseWith = (page) => {
  const format = JSON.parse(JSON.stringify(doc.createDocument(base, NOW))).format
  return doc.parseDocument(JSON.stringify({ format, version: 1, title: 't', createdAt: NOW, updatedAt: NOW, page: { template: 'blank', background: 'white', ...page }, items: [] }))
}

test('files without a layout load and re-save byte-identical', () => {
  const text = doc.stringifyDocument(doc.createDocument({ ...base, sheetHeight: 2500, canvas: 'cornell', size: 'a4' }, NOW))
  const parsed = doc.parseDocument(text)
  assert.equal(parsed.ok, true)
  assert.equal('layout' in parsed.document.page, false)
  assert.equal(doc.isLossyParse(parsed.document), false)
  const again = doc.stringifyDocument(doc.createDocument({ ...base, sheetHeight: parsed.document.page.sheetHeight, canvas: parsed.document.page.canvas, size: parsed.document.page.size, layout: parsed.document.page.layout }, NOW))
  assert.equal(again, text)
})

test("layout 'scroll' round-trips and is written only when set", () => {
  const withLayout = doc.createDocument({ ...base, layout: 'scroll' }, NOW)
  assert.equal(withLayout.page.layout, 'scroll')
  const parsed = doc.parseDocument(doc.stringifyDocument(withLayout))
  assert.equal(parsed.ok, true)
  assert.equal(parsed.document.page.layout, 'scroll')
  assert.equal(doc.isLossyParse(parsed.document), false)
  assert.equal(parsed.document.version, 1, 'file version unchanged')
  assert.equal('layout' in doc.createDocument(base, NOW).page, false)
  assert.equal('layout' in doc.createDocument({ ...base, layout: undefined }, NOW).page, false)
})

test('an unknown layout word is kept (and not lossy); invalid values make the parse lossy', () => {
  const future = parseWith({ layout: 'spread' })
  assert.equal(future.document.page.layout, 'spread')
  assert.equal(doc.isLossyParse(future.document), false)
  assert.equal(doc.parseDocument(doc.stringifyDocument(future.document)).document.page.layout, 'spread')
  for (const bad of [5, true, ['scroll'], 'Vertical Scroll!', { a: 1 }]) {
    const parsed = parseWith({ layout: bad })
    assert.equal(parsed.ok, true)
    assert.equal('layout' in parsed.document.page, false, JSON.stringify(bad))
    assert.equal(doc.isLossyParse(parsed.document), true, JSON.stringify(bad))
  }
})

test('a layout change is a change for autosave (sameSignature)', () => {
  const sig = (extra = {}) => ({ title: 't', template: 'blank', background: 'white', items: [], ...extra })
  assert.equal(doc.sameSignature(sig(), sig()), true)
  assert.equal(doc.sameSignature(sig(), sig({ layout: 'scroll' })), false)
  assert.equal(doc.sameSignature(sig({ layout: 'scroll' }), sig({ layout: 'scroll' })), true)
  assert.equal(doc.sameSignature(sig({ layout: 'scroll' }), sig({ layout: undefined })), false)
})

// ---- new-diagram choice --------------------------------------------------------------------------------------------

test('the new-diagram choice remembers the layout; old stored choices read as separate pages', () => {
  const old = choice.parseNewDiagramChoice(JSON.stringify({ style: 'clean', dark: false, canvas: 'dotted', shade: 'green' }))
  assert.equal('layout' in old, false)
  assert.equal('layout' in choice.newDiagramOptionsFor(old), false)
  const scroll = choice.parseNewDiagramChoice(JSON.stringify({ style: 'clean', dark: false, canvas: 'dotted', shade: 'green', layout: 'scroll' }))
  assert.equal(scroll.layout, 'scroll')
  assert.equal(choice.newDiagramOptionsFor(scroll).layout, 'scroll')
  assert.equal('layout' in choice.parseNewDiagramChoice(JSON.stringify({ layout: 'spread' })), false, 'only scroll is remembered')
  const stored = []
  choice.saveNewDiagramChoice(choice.choiceWithLayout(old, 'scroll'), { setItem: (key, value) => stored.push([key, value]) })
  assert.equal(stored[0][0], 'inkpad.newDiagram')
  assert.equal(JSON.parse(stored[0][1]).layout, 'scroll')
  assert.equal('layout' in choice.choiceWithLayout(scroll, undefined), false)
})

test('the page summary shows the layout', () => {
  assert.equal(picker.pageSummary({ size: 'a4' }, 'scroll'), 'A4 portrait · Scroll')
  assert.equal(picker.pageSummary({ size: 'a4' }), 'A4 portrait')
  assert.equal(picker.pageSummary({}, 'scroll'), 'Current · Scroll')
  assert.equal(picker.pageSummary({ size: 'a4' }, 'spread'), 'A4 portrait', 'unknown words read as separate pages')
})

// ---- wiring --------------------------------------------------------------------------------------------------------

test('wiring: neighbour pages are drawn outside the active workspace clip, inside the full-redraw branch, translated and clipped to their own workspace', () => {
  const branch = app.slice(app.indexOf('if (stackPages.length > 0) {'), app.indexOf('canvasItemsForRendering(routeConnectors(items)).forEach'))
  assert.ok(branch.length > 200)
  // the active clip is left before the neighbours and set again after them
  assert.match(branch, /target\.restore\(\)\s+for \(const index of stackPages\)/)
  assert.match(branch, /target\.translate\(0, dy\)/)
  assert.match(branch, /target\.rect\(workspaceBoundsRef\.current\.x[^\n]*\)\s+target\.clip\(\)/)
  assert.match(branch, /canvasItemsForRendering\(routeConnectors\(slot\.items\)\)\.forEach\(\(item\) => \{ if \(isItemVisible\(item, shifted\)\) drawItem\(target, item\) \}\)/)
  assert.match(branch, /strokeRect\(sheetBoundsRef\.current\.x \+ 0\.5/)
  assert.match(branch, /target\.restore\(\)\n\s+\}\n\s+target\.save\(\)\n\s+target\.beginPath\(\)/)
  // only in the full redraw (the pen frame paths are untouched)
  const live = app.slice(app.indexOf('const drawLiveFrame = () => {'), app.indexOf('liveStateRef.current = null\n    const startLive'))
  assert.doesNotMatch(live, /stackPages|visibleStackPages/)
})

test('wiring: the saved page picture is keyed on the layout, the pages array, the page index and the neighbour lists', () => {
  assert.match(app, /const stackNow: StackKey \| null = stackMemo \? stackMemo\.key : null/)
  assert.match(app, /key: \{ pages, page: pageIndexRef\.current, indexes, items: indexes\.map/)
  assert.match(app, /cache\.focus === focusRef\.current && sameStackKey\(cache\.stack, stackNow\)/)
  assert.match(app, /focus: focusRef\.current, stack: stackNow \}/)
  assert.match(app, /focus: ReadonlySet<string> \| null; stack: StackKey \| null \}/)
  // separate pages: no key at all
  assert.match(app, /const stackActive = !benchmarkBackground && scrollLayoutOn\(\)/)
})

test('wiring: a press switches the page only for the pen or the primary mouse button, before any tool handling', () => {
  const down = app.slice(app.indexOf('const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {'))
  const at = down.indexOf('if (scrollLayoutOn() && (event.pointerType')
  assert.ok(at > 0)
  assert.match(down.slice(at, at + 200), /scrollLayoutOn\(\) && \(event\.pointerType === 'pen' \|\| \(event\.pointerType === 'mouse' && event\.button === 0\)\)/)
  assert.match(down.slice(at, at + 600), /switchStackPage\(pressedPage, false\)/)
  // after the touch branch (touch stays navigation), before the first point is read for the tool
  assert.ok(at > down.indexOf("if (event.pointerType === 'touch') {"))
  assert.ok(at < down.indexOf('const rawPoint = getPoint(event)'))
  assert.ok(at < down.indexOf('if (selectionMode && startQuickConnectPress(event, point)) return'))
  assert.ok(at < down.indexOf('const buttonErase'))
  assert.doesNotMatch(down.slice(0, down.indexOf("if (event.pointerType === 'touch') {")), /switchStackPage/)
})

test('wiring: the switch shifts the view first, then shows the page like goToPage, and is refused while the pen is busy', () => {
  const body = app.slice(app.indexOf('const switchStackPage = '), app.indexOf('const stackRetryRef'))
  assert.match(body, /if \(next === active \|\| penBusy\(\)\) return false/)
  assert.ok(body.indexOf('commitTextEditor()') < body.indexOf('viewportRef.current = {'))
  assert.ok(body.indexOf('viewportRef.current = {') < body.indexOf('goToPage(next, true)'))
  assert.match(body, /activeSwitchShift\(next, active, stackStrideNow\(\), viewport\.scale\)/)
})

test('wiring: scrolling settles into the page under the centre, at gesture end, spring-back end and a plain view change', () => {
  assert.equal((app.match(/if \(!activateByView\(\)\) renderAll\(\)/g) ?? []).length, 3)
  const settle = app.slice(app.indexOf('const settleViewportGesture = () => {'), app.indexOf('const applyViewport = '))
  assert.equal((settle.match(/if \(!activateByView\(\)\) renderAll\(\)/g) ?? []).length, 2)
  const apply = app.slice(app.indexOf('const applyViewport = '), app.indexOf('const applyViewportRef'))
  assert.match(apply, /scheduleRender\(\)\n\s+return\n\s+\}\n\s+if \(skipRender\) \{ activateByView\(\); return \}[^\n]*\n\s+if \(!activateByView\(\)\) renderAll\(\)/)
  const activate = app.slice(app.indexOf('const activateByView = '), app.indexOf('const addPage = '))
  assert.match(activate, /pageIndexAtY\(centreY/)
  assert.match(activate, /stackSwitchBlocked\(\)/)
  assert.match(activate, /switchStackPage\(target, true\)/)
  const blocked = app.slice(app.indexOf('const stackSwitchBlocked = '), app.indexOf('const activateByView = '))
  for (const ref of ['penBusy()', 'textEditorRef.current', 'touchNav.touchCount()', 'activeDragRef.current', 'activeResizeRef.current', 'activeMarqueeRef.current']) assert.ok(blocked.includes(ref), ref)
  assert.match(app, /showPagePill\(pagePillText\(next, count\)\)/)
})

test('wiring: present mode hides the neighbours in both layouts, and separate pages keep the plain sheet clamp', () => {
  assert.match(app, /const scrollLayoutOn = \(\) => pageLayoutRef\.current === 'scroll' && !presentModeRef\.current/)
  assert.match(app, /const stackSheets = pageLayout === 'scroll' && !presentMode \?/)
  assert.match(app, /\}, \[pageLayout, presentMode\]\)/)
  const clamp = app.slice(app.indexOf('const clampView = '), app.indexOf('const [pagePill'))
  assert.match(clamp, /const stack = stackSpanNow\(\)\s+if \(stack\) \{/)
  assert.match(clamp, /\? rubberBandViewport\(viewport, width, height, sheetHeightRef\.current, DESK_MARGIN_PX, sheetWidthRef\.current, fitsWholeSheet\(\), fitWidthFloorRef\.current \?\? undefined\)\s+: clampViewportToSheet\(viewport, width, height, sheetHeightRef\.current, DESK_MARGIN_PX, sheetWidthRef\.current, fitsWholeSheet\(\), fitWidthFloorRef\.current \?\? undefined\)/)
  assert.match(app, /const stackSpanNow = \(\): StackSpan \| null => \{\s+if \(!scrollLayoutOn\(\)\) return null/)
})

test('wiring: the sheet layer wrapper shares the viewport transform, written only when it changes, and the active sheet layer is unchanged', () => {
  assert.match(app, /if \(stackTransformRef\.current !== transform\) stackLayer\.style\.transform = stackTransformRef\.current = transform/)
  assert.match(app, /pageIndexRef\.current \* stackStrideNow\(\) \* viewport\.scale/)
  assert.match(app, /ref=\{sheetLayerRef\}\s+className="sheet-layer"\s+aria-hidden="true"\s+data-board=\{chalkTextureApplies\(board\) \? theme : undefined\}\s+style=\{\{ width: sheetWidth, height: sheetHeight, \.\.\.\(chalkGrain/)
  assert.match(app, /\{stackSheets\}\s+<div\s+ref=\{sheetLayerRef\}/, 'neighbour sheets sit under the real sheet layer')
  assert.match(app, /stackSheetPages\(pageIndex, pageCount\)\.map/)
  assert.match(app, /pageBreakLabel\(index, pagesRef\.current\[index\]\?\.name\)/)
  assert.match(app, /className=\{`page-pill\$\{pagePill\.visible \? ' page-pill-visible' : ''\}`\} role="status" aria-live="polite"/)
})

test('wiring: layout flows through load, save, new diagram, menus and palette', async () => {
  const documents = await read('app/useDocuments.ts')
  assert.match(app, /pageLayoutRef\.current = loaded\.page\.layout\s+setPageLayout\(loaded\.page\.layout\)/)
  assert.match(app, /layout: pageLayoutRef\.current, lanes: lanesForSave/)
  assert.match(documents, /layout: options\.layout/)
  assert.match(documents, /layout: page\.layout,/)
  assert.match(app, /id: 'page:layout:scroll', label: 'Page layout: Vertical scroll', group: 'Pages'/)
  assert.match(app, /id: 'page:layout:separate', label: 'Page layout: Separate pages', group: 'Pages'/)
  assert.match(await read('app/TopLeftBar.tsx'), /<LayoutSwitch variant="menu" layout=\{props\.pageLayout\} onLayout=\{props\.onPageLayout\} \/>/)
  assert.match(await read('app/DesktopMenuSheet.tsx'), /id: 'page-layout', section: 'Page', label: 'Page layout'/)
  assert.match(await read('app/HomeScreen.tsx'), /<LayoutSwitch variant="home" layout=\{newChoice\.layout\}/)
  const switchSource = await read('app/PageSizePicker.tsx')
  assert.match(switchSource, /aria-label="Page layout"/)
  assert.match(switchSource, /aria-pressed=\{scroll === \(value === 'scroll'\)\}/)
  assert.match(switchSource, /'Separate pages'/)
  assert.match(switchSource, /'Vertical scroll'/)
  assert.match(switchSource, /props\.variant === 'menu' \? ' lane-touch' : ''/)
})
