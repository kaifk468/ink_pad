import assert from 'node:assert/strict'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const view = await loadModule('viewport.ts')
const input = await loadModule('desktopInput.ts')
const shortcuts = await loadModule('desktopShortcuts.ts')
const zoom = await loadModule('zoomMenu.ts')
const app = await readAppSource()

const sheet = { x: 0, y: 0, width: 1240, height: 1754 }

test('Fit width fills the window with the page plus the desk margin and keeps the top of the view', () => {
  const start = { scale: 0.5, offsetX: -40, offsetY: -300 } // canvas y at the view top = 600
  const next = view.fitWidthViewport(start, 1000, sheet, 72)
  assert.ok(Math.abs(next.scale - (1000 - 144) / 1240) < 1e-9)
  assert.ok(Math.abs(next.offsetX - 72) < 1e-9, 'sheet left edge sits one desk margin from the window edge')
  assert.ok(Math.abs(-next.offsetY / next.scale - 600) < 1e-9, 'the canvas y at the top of the view stays')
})

test('Fit width clamps the scale like other zooms and centres a narrow page', () => {
  const tiny = view.fitWidthViewport({ scale: 1, offsetX: 0, offsetY: 0 }, 4000, { x: 0, y: 0, width: 200, height: 200 }, 72)
  assert.equal(tiny.scale, view.MAX_ZOOM)
  assert.ok(Math.abs(tiny.offsetX - (4000 - 200 * view.MAX_ZOOM) / 2) < 1e-9)
  const huge = view.fitWidthViewport({ scale: 1, offsetX: 0, offsetY: 0 }, 800, { x: 0, y: 0, width: 5e6, height: 10 }, 72)
  assert.equal(huge.scale, view.MIN_ZOOM)
})

test('Shift+4, the zoom menu, the shortcut table and the palette carry Fit width', () => {
  const key = { key: '$', code: 'Digit4', shiftKey: true, ctrlKey: false, metaKey: false, altKey: false, repeat: false, target: null }
  assert.deepEqual(input.keyCommand(key, 'desktop'), { kind: 'zoomWidth' })
  assert.equal(input.keyCommand({ ...key, repeat: true }, 'desktop'), null)
  assert.ok(shortcuts.DESKTOP_SHORTCUTS.some((row) => row.keys === 'Shift+4' && row.group === 'View' && row.input))
  const desktop = zoom.zoomMenuItems({ locked: false, hasSelection: false, desktop: true }).find((item) => item.id === 'zoom:fit-width')
  assert.equal(desktop.label, 'Fit width')
  assert.equal(desktop.hint, 'Shift+4')
  assert.deepEqual(desktop.choice, { kind: 'fitWidth' })
  const tablet = zoom.zoomMenuItems({ locked: false, hasSelection: false, desktop: false }).find((item) => item.id === 'zoom:fit-width')
  assert.equal(tablet.hint, undefined)
  assert.equal(zoom.zoomMenuItems({ locked: true, hasSelection: false, desktop: false }).find((item) => item.id === 'zoom:fit-width').disabled, true)
  assert.match(app, /const fitWidthView = \(\) =>/)
  assert.match(app, /case 'zoomWidth': fitWidthView\(\)/)
  assert.match(app, /choice\.kind === 'fitWidth'/)
  assert.match(app, /id: 'view:fitWidth', label: 'Fit width'/)
  assert.match(app, /fitWidthViewport\(viewportRef\.current, rect\.width, sheetBoundsRef\.current, DESK_MARGIN_PX\)/)
})
