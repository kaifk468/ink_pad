import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const { centerOnPageMoves, canCenterOnPage, applyMoves } = await loadModule('arrange.ts')
const { canvasItemKey, getCanvasSelectionBounds } = await loadModule('canvasModel.ts')
const { contextMenuEntries } = await loadModule('desktopInput.ts')
const app = await readAppSource()
const panel = readFileSync(new URL('../src/app/ContextPanel.tsx', import.meta.url), 'utf8')

const rect = (id, x, y, width, height, extra = {}) => ({ kind: 'rectangle', id, x, y, width, height, strokeColor: '#000', strokeWidth: 2, ...extra })
const sheet = { width: 2000, height: 1000 }
const keysOf = (...items) => new Set(items.map(canvasItemKey))
const centre = (items, keys) => { const b = getCanvasSelectionBounds(items, keys); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }

test('a box centres on the sheet both ways, horizontally only, vertically only', () => {
  const a = rect(1, 100, 100, 200, 100)
  const keys = keysOf(a)
  const both = applyMoves([a], centerOnPageMoves([a], keys, sheet, 'both'))
  const c = centre(both, keys)
  assert.ok(Math.abs(c.x - 1000) < 0.01 && Math.abs(c.y - 500) < 0.01)
  const h = applyMoves([a], centerOnPageMoves([a], keys, sheet, 'horizontal'))
  assert.ok(Math.abs(centre(h, keys).x - 1000) < 0.01)
  assert.equal(h[0].y, 100)
  const v = applyMoves([a], centerOnPageMoves([a], keys, sheet, 'vertical'))
  assert.ok(Math.abs(centre(v, keys).y - 500) < 0.01)
  assert.equal(v[0].x, 100)
})

test('several items move as one rigid set (relative positions kept)', () => {
  const a = rect(1, 100, 100, 100, 100)
  const b = rect(2, 400, 300, 100, 100)
  const keys = keysOf(a, b)
  const out = applyMoves([a, b], centerOnPageMoves([a, b], keys, sheet, 'both'))
  assert.equal(out[1].x - out[0].x, 300)
  assert.equal(out[1].y - out[0].y, 200)
  const c = centre(out, keys)
  assert.ok(Math.abs(c.x - 1000) < 0.01 && Math.abs(c.y - 500) < 0.01)
})

test('already centred gives no moves; locked items do not move', () => {
  const a = rect(1, 900, 450, 200, 100)
  const sized = centre([a], keysOf(a))
  const exact = rect(1, 1000 - 100, 500 - 50, 200, 100)
  // Drawn bounds include the outline, which is symmetric, so an exactly centred box needs no move.
  assert.deepEqual(centerOnPageMoves([exact], keysOf(exact), sheet, 'both'), [])
  assert.ok(sized)
  const locked = rect(2, 0, 0, 100, 100, { locked: true })
  const free = rect(3, 200, 200, 100, 100)
  const moves = centerOnPageMoves([locked, free], keysOf(locked, free), sheet, 'both')
  assert.deepEqual(moves.map((m) => m.key), [canvasItemKey(free)])
  assert.equal(canCenterOnPage([locked], keysOf(locked)), false)
  assert.deepEqual(centerOnPageMoves([locked], keysOf(locked), sheet, 'both'), [])
})

test('a connector attached to a moved box follows it', () => {
  const a = rect(1, 100, 100, 100, 100)
  const b = rect(2, 600, 100, 100, 100)
  const c = { kind: 'connector', id: 3, start: { x: 200, y: 150 }, end: { x: 600, y: 150 }, color: '#000', width: 2, startAttachment: { rectangleId: 1, offsetX: 100, offsetY: 50 }, endAttachment: { rectangleId: 2, offsetX: 0, offsetY: 50 } }
  const items = [a, b, c]
  const out = applyMoves(items, centerOnPageMoves(items, keysOf(a, b), sheet, 'both'))
  const dx = out[0].x - a.x
  assert.ok(dx > 0)
  assert.equal(out[2].start.x, 200 + dx)
  assert.equal(out[2].end.x, 600 + dx)
})

test('the shift is clamped to the workspace', () => {
  const a = rect(1, 0, 0, 100, 100)
  const moves = centerOnPageMoves([a], keysOf(a), sheet, 'both', { x: -50, y: -50, width: 400, height: 400 })
  assert.ok(moves[0].dx < 400 && moves[0].dy < 400)
  assert.ok(moves[0].dx > 0 && moves[0].dy > 0)
})

test('entries, palette, panel and wiring', () => {
  const base = { hasSelection: true, clipboardHasItems: false, pageHasItems: true, canEditText: false, lockedTarget: null, anyLocked: false }
  const on = contextMenuEntries({ ...base, canCenterPage: true }).filter((e) => e.action.startsWith('centerPage'))
  assert.deepEqual(on.map((e) => e.action), ['centerPage', 'centerPageHorizontal', 'centerPageVertical'])
  assert.ok(on.every((e) => e.section === 'arrange'))
  assert.ok(!contextMenuEntries(base).some((e) => e.action.startsWith('centerPage')))
  assert.match(app, /case 'centerPageHorizontal': centerSelectionOnPage\('horizontal'\)/)
  for (const label of ['Center on page', 'Center on page horizontally', 'Center on page vertically']) assert.match(app, new RegExp(`label: '${label}'`))
  assert.match(app, /\.\.\.\(canCenterOnPage\(strokesRef\.current, currentSelectionKeys\(\)\) \? \[/)
  assert.match(panel, /aria-label="Center on page horizontally"[\s\S]*?onCenter\('horizontal'\)/)
  assert.match(app, /centerPage=\{canCenterOnPage/)
  assert.match(app, /const centerSelectionOnPage = [\s\S]{0,700}arrangeSelection\(moves\)/)
})
