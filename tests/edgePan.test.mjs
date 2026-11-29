import assert from 'node:assert/strict'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const m = await loadModule('edgePan.ts')
const app = await readAppSource()
const rect = { left: 0, top: 0, right: 1000, bottom: 600 }

test('touch never auto-pans; mouse and pen do', () => {
  assert.equal(m.edgePanPointerAllowed('touch'), false)
  assert.equal(m.edgePanPointerAllowed('mouse'), true)
  assert.equal(m.edgePanPointerAllowed('pen'), true)
})

test('band: inside 32 px of an edge, nothing in the middle', () => {
  assert.equal(m.inEdgeBand(500, 300, rect), false)
  assert.equal(m.inEdgeBand(33, 300, rect), false)
  assert.equal(m.inEdgeBand(31, 300, rect), true)
  assert.equal(m.inEdgeBand(500, 569, rect), true)
})

test('velocity grows linearly toward the edge and is capped at 18', () => {
  assert.deepEqual(m.edgePanVelocity(500, 300, rect), { x: 0, y: 0 })
  assert.equal(m.edgePanVelocity(1000, 300, rect).x, 18)
  assert.equal(m.edgePanVelocity(1100, 300, rect).x, 18)
  assert.equal(m.edgePanVelocity(984, 300, rect).x, 9)
  assert.equal(m.edgePanVelocity(0, 300, rect).x, -18)
  assert.equal(m.edgePanVelocity(500, 0, rect).y, -18)
  assert.equal(m.edgePanVelocity(500, 600, rect).y, 18)
})

test('corners pan diagonally', () => {
  assert.deepEqual(m.edgePanVelocity(0, 600, rect), { x: -18, y: 18 })
})

test('step waits 150 ms in the band, then pans; leaving the band resets', () => {
  let r = m.edgePanStep({ enteredAt: null }, 1000, 300, rect, 1000)
  assert.equal(r.dx, 0)
  r = m.edgePanStep(r.state, 1000, 300, rect, 1100)
  assert.equal(r.dx, 0)
  r = m.edgePanStep(r.state, 1000, 300, rect, 1150)
  assert.equal(r.dx, 18)
  r = m.edgePanStep(r.state, 500, 300, rect, 1200)
  assert.deepEqual([r.dx, r.dy, r.state.enteredAt], [0, 0, null])
  r = m.edgePanStep(r.state, 1000, 300, rect, 1210)
  assert.equal(r.dx, 0)
})

test('wiring: auto-pan is limited to non-touch edit drags and uses the normal viewport setter', () => {
  assert.match(app, /from '\.\/edgePan'/)
  assert.match(app, /const editDragActive = [\s\S]{0,200}activeStrokeRef\.current\) return false[\s\S]{0,700}activeMarqueeRef[\s\S]{0,200}!resize\.created[\s\S]{0,100}activeEndpointRef/)
  assert.match(app, /const trackEdgePan = [\s\S]{0,200}activeStrokeRef\.current \|\| !edgePanPointerAllowed\(event\.pointerType\) \|\| !editDragActive\(event\.pointerId\)/)
  assert.match(app, /edgePanStep\(pan\.state/)
  assert.match(app, /applyViewportRef\.current\(panViewport\(before, -limited\.dx, -limited\.dy\)/)
  assert.match(app, /new PointerEvent\('pointermove'/)
  assert.match(app, /stackSwitchBlocked = \(\) => penBusy\(\) \|\| edgePanRef\.current !== null/)
  // not wired into the ink stroke path
  assert.doesNotMatch(app, /appendStrokeSample[^\n]*edgePan/)
})

test('arming needs a real drag, not a press', () => {
  assert.equal(m.edgePanArmedByDistance(10, 10, 10, 10, 1), false)
  assert.equal(m.edgePanArmedByDistance(10, 10, 12, 10, 1), false)
  assert.equal(m.edgePanArmedByDistance(10, 10, 20, 10, 1), true)
  assert.equal(m.edgePanArmedByDistance(10, 10, 12, 10, 0.5), false) // distance is measured on screen
  assert.match(app, /const editDragStarted = [\s\S]{0,900}activeDragRef\.current\.moved[\s\S]{0,300}lassoDragRef\.current\.moved[\s\S]{0,300}resize\.moved[\s\S]{0,200}activeEndpointRef\.current\.dragged/)
  assert.match(app, /if \(!editDragStarted\(event\.pointerId\)\) return/)
})

test('one redraw per pan frame, one rAF loop, scroll layout stops at the page edge', () => {
  assert.match(app, /applyViewportRef\.current\(panViewport\(before, -limited\.dx, -limited\.dy\), false, true\)/)
  assert.match(app, /if \(skipRender\) \{ activateByView\(\); return \}/)
  assert.match(app, /if \(edgePanRef\.current !== pan\) return/)
  const view = { scale: 1, offsetX: 0, offsetY: -100 }
  const bounds = { x: 0, y: 0, width: 800, height: 1000 }
  const size = { width: 1000, height: 600 }
  // right edge of the page (800) is already on screen: no more pan right; the page bottom (900) is below the screen: pan down allowed
  assert.deepEqual(m.edgePanStopAtBounds(10, 10, view, bounds, size), { dx: 0, dy: 10 })
  // top edge (-100) is above the screen: pan up allowed; left edge (0) is on screen: no pan left
  assert.deepEqual(m.edgePanStopAtBounds(-10, -10, view, bounds, size), { dx: 0, dy: -10 })
  assert.deepEqual(m.edgePanStopAtBounds(0, 10, { ...view, offsetY: -500 }, bounds, size), { dx: 0, dy: 0 }) // bottom (500) on screen
})
