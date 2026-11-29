import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'
import { readAppSource } from './helpers/appSource.mjs'

const pp = await loadModule('pagePicker.ts')
const ps = await loadModule('pageSize.ts')
const choiceMod = await loadModule('newDiagramChoice.ts')
const doc = await loadModule('documentFormat.ts')
const menuSearch = await loadModule('app/menuSearch.ts')
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')
const picker = await read('app/PageSizePicker.tsx')
const sheet = await read('app/DesktopMenuSheet.tsx')
const bar = await read('app/TopLeftBar.tsx')
const home = await read('app/HomeScreen.tsx')
const docs = await read('app/useDocuments.ts')
const css = await read('styles.css')
const app = await readAppSource()

test('the tile list is Current, Wide, A4, A5, Letter, Slide 16:9, Slide 4:3, Tall, Custom with names and dimensions', () => {
  const tiles = pp.pageTiles({})
  assert.deepEqual(tiles.map((tile) => tile.id), ['current', 'wide', 'a4', 'a5', 'letter', 'slide', 'slide43', 'tall', 'custom'])
  assert.deepEqual(tiles.map((tile) => tile.caption), [
    'Current · 2500 × 1500', 'Wide · 3500 × 2000', 'A4 · 1240 × 1754', 'A5 · 874 × 1240', 'Letter · 1275 × 1650',
    'Slide 16:9 · 1920 × 1080', 'Slide 4:3 · 1600 × 1200', 'Tall · 1400 × 4200', 'Custom · 1500 × 1000',
  ])
  assert.deepEqual(tiles.filter((tile) => tile.selected).map((tile) => tile.id), ['current'])
})

test('the chosen tile is marked and shows its orientation or custom size; the others show their defaults', () => {
  const landscape = pp.pageTiles({ size: 'a4', orient: 'landscape' })
  assert.deepEqual(landscape.filter((tile) => tile.selected).map((tile) => tile.id), ['a4'])
  assert.equal(landscape.find((tile) => tile.id === 'a4').sub, '1754 × 1240')
  assert.equal(landscape.find((tile) => tile.id === 'a5').sub, '874 × 1240')
  assert.equal(pp.pageTiles({ size: 'custom', custom: { width: 1000, height: 1000 } }).find((tile) => tile.id === 'custom').sub, '1000 × 1000')
})

test('a stored spec maps to a choice; unknown words and no size are Current', () => {
  assert.deepEqual(pp.pageChoiceOf({}), {})
  assert.deepEqual(pp.pageChoiceOf(undefined), {})
  assert.deepEqual(pp.pageChoiceOf({ size: 'future-size' }), {})
  assert.deepEqual(pp.pageChoiceOf({ size: 'a4' }), { size: 'a4', orient: 'portrait' })
  assert.deepEqual(pp.pageChoiceOf({ size: 'slide' }), { size: 'slide', orient: 'landscape' })
  assert.deepEqual(pp.pageChoiceOf({ size: 'custom', width: 1000, height: 1000 }), { size: 'custom', custom: { width: 1000, height: 1000 } })
})

test('tapping a tile: default orientation for paper, Current clears, Custom starts from the shown sheet', () => {
  assert.deepEqual(pp.choiceForTile('a4', { size: 'slide', orient: 'landscape' }), { size: 'a4', orient: 'portrait' })
  assert.deepEqual(pp.choiceForTile('slide', {}), { size: 'slide', orient: 'landscape' })
  assert.deepEqual(pp.choiceForTile('current', { size: 'a4', orient: 'portrait' }), {})
  assert.deepEqual(pp.choiceForTile('custom', {}, { width: 1240, height: 1754 }), { size: 'custom', custom: { width: 1240, height: 1750 } })
  assert.deepEqual(pp.choiceForTile('custom', { size: 'custom', custom: { width: 900, height: 700 } }, { width: 1, height: 1 }), { size: 'custom', custom: { width: 900, height: 700 } })
  assert.deepEqual(pp.choiceForTile('custom', {}, { width: 2500, height: 1500 }).custom, { width: 2500, height: 1500 })
})

test('the orientation switch only applies to sizes that have one', () => {
  assert.equal(pp.hasOrientation(undefined), false)
  assert.equal(pp.hasOrientation('custom'), false)
  for (const word of ['a4', 'a5', 'letter', 'wide', 'slide', 'slide43', 'tall']) assert.equal(pp.hasOrientation(word), true, word)
  assert.deepEqual(pp.choiceWithOrient({ size: 'a4', orient: 'portrait' }, 'landscape'), { size: 'a4', orient: 'landscape' })
  assert.deepEqual(pp.choiceWithOrient({}, 'landscape'), {})
  const custom = { size: 'custom', custom: { width: 1000, height: 1000 } }
  assert.equal(pp.choiceWithOrient(custom, 'landscape'), custom)
})

test('custom input is clamped to the limits and rounded to 10; anything that is not a number is never applied', () => {
  assert.equal(pp.parseCustomInput('1000', 'width'), 1000)
  assert.equal(pp.parseCustomInput('  1234 ', 'width'), 1230)
  assert.equal(pp.parseCustomInput('10', 'width'), 600)
  assert.equal(pp.parseCustomInput('99999', 'width'), 5000)
  assert.equal(pp.parseCustomInput('99999', 'height'), 6000)
  assert.equal(pp.parseCustomInput('599', 'height'), 600)
  assert.equal(pp.parseCustomInput('1000.4', 'height'), 1000)
  for (const bad of ['', '   ', 'abc', '-500', '1e3', '12px', 'NaN', 'Infinity', '1,000', '0x10']) assert.equal(pp.parseCustomInput(bad, 'width'), null, JSON.stringify(bad))
  assert.equal(ps.CUSTOM_WIDTH_MIN, pp.CUSTOM_LIMITS.width.min)
  assert.equal(ps.CUSTOM_HEIGHT_MAX, pp.CUSTOM_LIMITS.height.max)
})

test('an edited field gives the next choice, or null when invalid or unchanged', () => {
  const choice = { size: 'custom', custom: { width: 1500, height: 1000 } }
  assert.deepEqual(pp.choiceWithCustomAxis(choice, 'width', '2000'), { size: 'custom', custom: { width: 2000, height: 1000 } })
  assert.deepEqual(pp.choiceWithCustomAxis(choice, 'height', '99999'), { size: 'custom', custom: { width: 1500, height: 6000 } })
  assert.equal(pp.choiceWithCustomAxis(choice, 'width', 'x'), null)
  assert.equal(pp.choiceWithCustomAxis(choice, 'width', '1504'), null)
  assert.equal(pp.choiceWithCustomAxis({ size: 'a4', orient: 'portrait' }, 'width', '2000'), null)
})

test('summary, label and the enlarged notice', () => {
  assert.equal(pp.pageSummary({}), 'Current')
  assert.equal(pp.pageSummary({ size: 'a4' }), 'A4 portrait')
  assert.equal(pp.pageSummary({ size: 'a4', orient: 'landscape' }), 'A4 landscape')
  assert.equal(pp.pageSummary({ size: 'custom', width: 1000, height: 1000 }), 'Custom 1000 × 1000')
  assert.equal(pp.enlargedNotice({ size: 'a4' }), 'Some content is outside A4 portrait; the page stays larger until you move it.')
})

test('setPageSizeArgs gives what App.setPageSize takes', () => {
  assert.deepEqual(pp.setPageSizeArgs({}), [undefined, undefined, undefined])
  assert.deepEqual(pp.setPageSizeArgs({ size: 'a4', orient: 'landscape' }), ['a4', 'landscape', undefined])
  assert.deepEqual(pp.setPageSizeArgs({ size: 'custom', custom: { width: 1000, height: 1000 } }), ['custom', undefined, { width: 1000, height: 1000 }])
})

test('the preview rectangle is proportional, centred and inside the tile', () => {
  for (const tile of pp.pageTiles({})) {
    const rect = pp.pagePreviewRect(tile.dims)
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= 72 && rect.y + rect.height <= 48, tile.id)
    assert.ok(Math.abs(rect.width / rect.height - tile.dims.width / tile.dims.height) < 0.05, tile.id)
  }
})

test('the page picker keywords find the Page row by size name and orientation', () => {
  const entry = { label: 'Page size', keywords: pp.PAGE_PICKER_KEYWORDS }
  for (const query of ['a4', 'letter', 'slide', 'landscape', 'portrait', 'custom', 'width', 'paper']) assert.equal(menuSearch.matchesMenuQuery(entry, query), true, query)
})

test('the new-diagram choice keeps the page size, and an old stored choice is Current', () => {
  assert.deepEqual(choiceMod.parseNewDiagramChoice('{"style":"clean","dark":false,"canvas":"dotted"}').page, undefined)
  assert.equal('page' in choiceMod.parseNewDiagramChoice('{"style":"clean","canvas":"dotted"}'), false)
  const store = {}
  const storage = { getItem: (key) => store[key] ?? null, setItem: (key, value) => { store[key] = value } }
  choiceMod.saveNewDiagramChoice({ style: 'clean', dark: false, canvas: 'dotted', shade: 'green', page: { size: 'a4', orient: 'landscape' } }, storage)
  assert.deepEqual(JSON.parse(store['inkpad.newDiagram']).page, { size: 'a4', orient: 'landscape' })
  assert.deepEqual(choiceMod.loadNewDiagramChoice(storage).page, { size: 'a4', orient: 'landscape' })
  choiceMod.saveNewDiagramChoice({ style: 'clean', dark: false, canvas: 'dotted', shade: 'green', page: { size: 'custom', custom: { width: 99999, height: 700 } } }, storage)
  assert.deepEqual(choiceMod.loadNewDiagramChoice(storage).page, { size: 'custom', custom: { width: 5000, height: 700 } })
  assert.equal(choiceMod.parseNewDiagramChoice('{"style":"clean","canvas":"dotted","page":{"size":"hologram"}}').page, undefined)
  assert.equal(choiceMod.parseNewDiagramChoice('{"page":"a4"}').page, undefined)
})

test('a new diagram starts with exactly the chosen size and no size when Current', () => {
  const base = { style: 'clean', dark: false, canvas: 'dotted', shade: 'green' }
  const make = (choice) => {
    const options = choiceMod.newDiagramOptionsFor(choice)
    return doc.createDocument({ template: options.template, background: 'white', canvas: options.canvas, board: options.board, sketchy: options.sketchy, size: options.size, orient: options.orient, width: options.width, height: options.height, items: [] })
  }
  assert.deepEqual(choiceMod.newDiagramOptionsFor(base), { template: 'dotted', canvas: undefined, board: undefined, sketchy: false })
  const current = make(base)
  assert.equal(current.page.size, undefined)
  assert.equal(make({ ...base, page: { size: 'a4', orient: 'portrait' } }).page.size, 'a4')
  assert.equal(make({ ...base, page: { size: 'a4', orient: 'portrait' } }).page.orient, undefined)
  const slide = make({ ...base, page: { size: 'slide', orient: 'portrait' } })
  assert.deepEqual([slide.page.size, slide.page.orient], ['slide', 'portrait'])
  const custom = make({ ...base, page: { size: 'custom', custom: { width: 1000, height: 1000 } } })
  assert.deepEqual([custom.page.size, custom.page.width, custom.page.height], ['custom', 1000, 1000])
  assert.deepEqual(choiceMod.choiceWithPage({ ...base, page: { size: 'a4', orient: 'portrait' } }, {}), base)
})

test('wiring: both menus render the picker, the sheet row is searchable, the palette opens the Page section', () => {
  assert.match(picker, /aria-label="Page orientation"/)
  assert.match(picker, /aria-pressed=\{orient === value\}/)
  assert.match(picker, /type="number"[^>]*step=\{CUSTOM_STEP\}/)
  assert.match(picker, /onBlur=\{commit\}/)
  assert.match(picker, /event\.key === 'Enter'/)
  assert.match(picker, /role="status"/)
  // Escape drops the typed text, leaves the field without applying it, and the next Escape closes the menu.
  assert.match(picker, /event\.key === 'Escape'\) \{ event\.preventDefault\(\); cancelRef\.current = true;[^}]*blur\(\)/)
  assert.match(picker, /if \(cancelRef\.current\) \{ cancelRef\.current = false; setDraft\(String\(value\)\); return \}/)
  assert.match(bar, /<MenuSection id="page" variant="menu"[^\n]*\n\s*<PageSizePicker variant="menu" touch=\{true\}/)
  assert.match(sheet, /id: 'page-size', section: 'Page', label: 'Page size', keywords: PAGE_PICKER_KEYWORDS/)
  assert.match(sheet, /<PageSizePicker variant="ms" touch=\{false\}/)
  assert.match(bar, /pageSpec\?: PageSpec/)
  assert.match(app, /pageSpec=\{pageSpec\}\s+onPageSize=\{setPageSize\}\s+pageLayout=\{pageLayout\}\s+onPageLayout=\{choosePageLayout\}\s+sheetEnlarged=\{sheetEnlarged\}/)
  assert.match(app, /id: 'page:size:custom', label: 'Page size: Custom…'[^\n]*setMenuTarget\('page'\); setMenuRequest/)
  assert.match(app, /menuTarget=\{menuTarget\}/)
  // The temporary palette entries stay.
  assert.match(app, /id: 'page:size:current'/)
})

test('wiring: the new-diagram chooser has page size tiles and passes the size to the document', () => {
  assert.match(home, /<PageSizePicker variant="home"[^\n]*choice=\{newChoice\.page \?\? \{\}\}[^\n]*choiceWithPage\(newChoice, page\)/)
  assert.ok(home.indexOf('Page size</p>') < home.indexOf('Canvas (tap one to create)'))
  assert.match(docs, /size: options\.size, orient: options\.orient, width: options\.width, height: options\.height/)
})

test('styles: 44px touch targets on the tablet, 36px desktop rows, nothing but the chevron animates', () => {
  assert.match(css, /\.menu-fold \{ min-height: 44px/)
  assert.match(css, /\.pp-field\.touch input \{ height: 44px/)
  assert.match(css, /\.app-shell\[data-input-mode="desktop"\] \.ms-fold \{ min-height: 36px/)
  assert.match(css, /\.fold-chevron \{[^}]*transition: transform 120ms/)
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.fold-chevron \{ transition: none; \} \}/)
})

test('UI round 11: desktop page tiles show paper sizes, ratios and words; touch keeps pixel sizes', () => {
  const tiles = Object.fromEntries(pp.pageTiles({}).map((t) => [t.id, t]))
  assert.equal(tiles.a4.hint, '210 × 297 mm')
  assert.equal(tiles.letter.hint, '8.5 × 11 in')
  assert.equal(tiles.slide.hint, '16:9')
  assert.equal(tiles.current.hint, 'Grows')
  assert.equal(tiles.custom.hint, tiles.custom.sub)
  const land = pp.pageTiles({ size: 'a4', orient: 'landscape' }).find((t) => t.id === 'a4')
  assert.equal(land.hint, '297 × 210 mm')
  assert.match(land.caption, /× /) // tooltip keeps the pixel size
  assert.match(picker, /props\.touch \? tile\.sub : tile\.hint/)
})
