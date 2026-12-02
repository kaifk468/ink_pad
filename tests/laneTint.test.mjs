import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const lanes = await loadModule('canvasLanes.ts')
const t = await loadModule('pageTemplates.ts')
const doc = await loadModule('documentFormat.ts')
const exp = await loadModule('sheetExport.ts')
const board = await loadModule('boardStyle.ts')
const app = await readAppSource()
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')

const base = { template: 'blank', background: 'white', canvas: 'lanes', items: [] }
const stamp = '2026-11-29T00:00:00.000Z'
const roundTrip = (input) => {
  const parsed = doc.parseDocument(JSON.stringify(doc.createDocument(input, stamp)))
  assert.equal(parsed.ok, true)
  return parsed
}
const fileWith = (page) => JSON.stringify({ format: 'inkpad-document', version: 1, title: 'x', createdAt: 'a', updatedAt: 'b', page: { template: 'blank', background: 'white', ...page }, items: [] })

test('laneTint is on only for tint: true; sameLanes notices it; laneSetupOnly inherits it', () => {
  assert.equal(lanes.laneTint(undefined), false)
  assert.equal(lanes.laneTint({}), false)
  assert.equal(lanes.laneTint({ tint: true }), true)
  assert.equal(lanes.laneTint({ tint: 'yes' }), false)
  assert.equal(lanes.sameLanes({ count: 3 }, { count: 3, tint: true }), false)
  assert.equal(lanes.sameLanes({ tint: true }, { tint: true }), true)
  assert.deepEqual(lanes.laneSetupOnly({ count: 3, names: ['a'], tint: true }), { count: 3, tint: true })
  assert.equal(lanes.laneSetupOnly({ names: ['a'] }), undefined)
})

test('saved format: old file re-saves identically, tint true round-trips, false is quietly absent, others are lossy', () => {
  const first = JSON.stringify(doc.createDocument({ ...base, lanes: { count: 3 } }, stamp))
  assert.doesNotMatch(first, /tint/)
  const parsed = doc.parseDocument(first)
  assert.equal(JSON.stringify(doc.createDocument({ ...base, lanes: parsed.document.page.lanes }, stamp)), first)
  const on = roundTrip({ ...base, lanes: { count: 3, tint: true } })
  assert.deepEqual(on.document.page.lanes, { count: 3, tint: true })
  assert.equal(on.document.version, 1)
  assert.equal(doc.isLossyParse(on.document), false)
  const off = doc.parseDocument(fileWith({ canvas: 'lanes', lanes: { count: 3, tint: false } }))
  assert.deepEqual(off.document.page.lanes, { count: 3 })
  assert.equal(doc.isLossyParse(off.document), false)
  for (const bad of ['yes', 1, 0, null, {}, []]) {
    const lossy = doc.parseDocument(fileWith({ canvas: 'lanes', lanes: { count: 3, tint: bad } }))
    assert.equal(doc.isLossyParse(lossy.document), true, JSON.stringify(bad))
    assert.deepEqual(lossy.document.page.lanes, { count: 3 }, JSON.stringify(bad))
  }
  assert.deepEqual(roundTrip({ ...base, lanes: { tint: true } }).document.page.lanes, { tint: true })
})

test('sheet layer: tint adds one bottom layer tiled every two lanes, rows and columns', () => {
  const marks = t.PAGE_MARKS_LIGHT
  const frame = { width: 2500, baseHeight: 1500 }
  const plain = t.getPageTemplateCss('lanes', 'standard', marks, { count: 3 }, frame)
  const rows = t.getPageTemplateCss('lanes', 'standard', marks, { count: 3, tint: true }, frame)
  assert.equal(rows.backgroundImage.startsWith(plain.backgroundImage), true)
  assert.match(rows.backgroundImage, /linear-gradient\(to bottom, transparent 500px, rgba\(32, 33, 36, 0\.05\) 500px\)$/)
  assert.equal(rows.backgroundSize, `${plain.backgroundSize}, 100% 1000px`)
  const cols = t.getPageTemplateCss('lanes', 'standard', marks, { dir: 'columns', count: 5, tint: true }, frame)
  assert.match(cols.backgroundImage, /linear-gradient\(to right, transparent 500px, rgba\(32, 33, 36, 0\.05\) 500px\)$/)
  assert.match(cols.backgroundSize, /, 1000px 100%$/)
  const fixed = t.getPageTemplateCss('lanes', 'standard', marks, { count: 2, tint: true }, { width: 1000, baseHeight: 1200 })
  assert.match(fixed.backgroundSize, /100% 1200px$/)
})

test('tint colour reads on every board: ink at 5% on light, 7% on dark and both chalk boards', () => {
  assert.equal(t.laneTintColor(undefined), 'rgba(32, 33, 36, 0.05)')
  for (const id of ['light', 'dark', 'chalk', 'chalkblack']) {
    const palette = board.boardPalette(id)
    const color = t.laneTintColor(palette.ink)
    const alpha = Number(color.match(/, ([\d.]+)\)$/)[1])
    assert.ok(alpha >= 0.05 && alpha <= 0.07, `${id} ${color}`)
    if (id !== 'light') assert.equal(alpha, 0.07)
    const css = t.getPageTemplateCss('lanes', 'standard', palette, { tint: true }, { width: 2500, baseHeight: 1500 })
    assert.ok(css.backgroundImage.endsWith(`${color} 375px)`), id)
  }
  const adjusted = t.effectiveMarks(board.boardPalette('chalk'), 'faint', '#243b33', '#f2f1e8')
  assert.equal(adjusted.ink, '#f2f1e8')
})

test('minimap overview fills the tinted lanes (2nd, 4th ...) and keeps alternating on repeated rows', () => {
  const calls = []
  const state = {}
  const ctx = new Proxy(state, {
    get: (target, key) => (key === 'fillRect' ? (...a) => calls.push([target.fillStyle, a]) : key in target ? target[key] : () => {}),
    set: (target, key, value) => { target[key] = value; return true },
  })
  const draw = (settings, height) => {
    calls.length = 0
    t.drawPageTemplateOverview(ctx, 'lanes', { x: 0, y: 0, width: 250, height }, t.PAGE_MARKS_LIGHT, settings, { width: 2500, baseHeight: 1500 }, 2500)
    return calls.filter(([style]) => style === 'rgba(32, 33, 36, 0.05)')
  }
  assert.equal(draw({ count: 4 }, 150).length, 0)
  assert.deepEqual(draw({ count: 4, tint: true }, 150).map(([, a]) => a), [[0, 37.5, 250, 37.5], [0, 112.5, 250, 37.5]])
  assert.equal(draw({ count: 4, tint: true }, 300).length, 4)
})

test('SVG export draws the tinted lanes with the board ink', () => {
  const svgOf = (extra) => exp.buildSheetSvg([], { width: 2500, height: 1500, template: 'lanes', backgroundColor: '#ffffff', ...extra })
  const light = svgOf({ lanes: { count: 3, tint: true } })
  assert.equal((light.match(/fill="rgba\(32, 33, 36, 0\.05\)"/g) ?? []).length, 1)
  assert.match(light, /<rect x="0" y="500" width="2500" height="500" fill="rgba\(32, 33, 36, 0\.05\)"\/>/)
  assert.equal((svgOf({ lanes: { count: 3 } }).match(/0\.05\)/g) ?? []).length, 0)
  const dark = svgOf({ board: 'chalk', lanes: { dir: 'columns', count: 4, tint: true } })
  assert.equal((dark.match(/fill="rgba\(242, 241, 232, 0\.07\)"/g) ?? []).length, 2)
  assert.match(dark, /<rect x="625" y="0" width="625" height="1500" fill="rgba\(242, 241, 232, 0\.07\)"\/>/)
  const rows = svgOf({ height: 3000, lanes: { count: 4, tint: true } })
  assert.equal((rows.match(/fill="rgba\(32, 33, 36, 0\.05\)"/g) ?? []).length, 4)
})

test('wiring: Tint lanes switch in the shared lane controls, page setting merge, no undo, load and new paths', async () => {
  const controls = await read('app/LaneControls.tsx')
  const top = await read('app/TopLeftBar.tsx')
  const sheet = await read('app/DesktopMenuSheet.tsx')
  assert.match(controls, /aria-label="Tint lanes"/)
  assert.match(controls, /onLanes\?\.\(\{ tint: on \? true : undefined \}\)/)
  assert.match(top, /<LaneControls variant="menu"/)
  assert.match(sheet, /<LaneControls key=\{row\.id\} variant="ms"/)
  assert.match(app, /if \(merged\.tint !== true\) delete merged\.tint/)
  assert.match(app, /pageLanesRef\.current = loaded\.page\.lanes/)
  assert.match(await read('app/useDocuments.ts'), /laneSetupOnly\(page\.lanes\)/)
  const start = app.indexOf('const updateLanes =')
  assert.doesNotMatch(app.slice(start, start + 1200), /pushHistory|recordHistory|undo/i)
})
