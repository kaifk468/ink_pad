import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { loadModule } from './helpers/loadModule.mjs'

const styles = await loadModule('boardStyle.ts')
const colors = await loadModule('boardColors.ts')
const picker = await loadModule('boardPicker.ts')
const choice = await loadModule('newDiagramChoice.ts')
const doc = await loadModule('documentFormat.ts')
const texture = await loadModule('chalkTexture.ts')
const sheet = await loadModule('sheetExport.ts')
const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')

const black = styles.boardPalette('chalkblack')
const green = styles.boardPalette('chalk')

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
const stroke = (color) => ({ kind: 'stroke', id: 1, color, width: 3, points: [{ x: 0, y: 0 }, { x: 5, y: 5 }] })

test('isChalkBoard covers both shades only; the black board is its own palette', () => {
  assert.equal(styles.isChalkBoard('chalk'), true)
  assert.equal(styles.isChalkBoard('chalkblack'), true)
  for (const b of [undefined, 'dark', '', 'future']) assert.equal(styles.isChalkBoard(b), false)
  assert.equal(styles.boardTheme('chalkblack'), 'chalkblack')
  assert.equal(styles.boardTheme('chalk'), 'chalk')
  assert.equal(styles.boardTheme('future-board'), 'light')
  assert.equal(styles.boardStyleOf('chalkblack', false), 'chalk')
  assert.equal(styles.chalkShadeOf('chalkblack'), 'black')
  assert.equal(styles.chalkShadeOf('chalk'), 'green')
  assert.deepEqual(styles.boardFieldsFor('chalk', false, 'black'), { board: 'chalkblack', sketchy: true })
  assert.deepEqual(styles.boardFieldsFor('chalk', false), { board: 'chalk', sketchy: true })
})

test('format round trip: chalkblack saved and loaded, chalk and old files unchanged', () => {
  const save = (board) => doc.createDocument({ template: 'blank', background: 'white', board, items: [] }, '2026-11-28T00:00:00.000Z')
  assert.equal(save('chalkblack').page.board, 'chalkblack')
  assert.equal(save('chalk').page.board, 'chalk')
  assert.equal(save(undefined).page.board, undefined)
  const parse = (board) => doc.parseDocument(JSON.stringify(save(board)))
  assert.equal(parse('chalkblack').document.page.board, 'chalkblack')
  assert.equal(doc.isLossyParse(parse('chalkblack')), false)
  assert.equal(parse('chalk').document.page.board, 'chalk')
  assert.equal(parse(undefined).document.page.board, undefined)
})

test('colour resolution on chalkblack follows the chalk rules', () => {
  assert.equal(colors.resolveItemForBoard(stroke('#202124'), black).color, black.ink)
  assert.equal(black.ink, green.ink)
  assert.equal(colors.resolveItemForBoard(stroke('#e45b55'), black).color, '#e45b55')
  assert.equal(colors.sheetColorForBoard('chalkblack', '#fff8dc'), black.sheet)
  assert.notEqual(black.sheet, green.sheet)
  assert.notEqual(black.desk, green.desk)
  const base = [{ name: 'a', value: '#202124' }, { name: 'b', value: '#1' }, { name: 'c', value: '#2' }, { name: 'd', value: '#3' }, { name: 'e', value: '#4' }]
  const pens = colors.penColorsForBoard('chalkblack', base)
  assert.equal(pens[0].name, 'Chalk white')
  assert.deepEqual(pens.slice(1).map((c) => c.value), ['#f6d365', '#f4a6b8', '#8cc8f0', '#a8e0a0'])
  assert.equal(colors.fillColorsForBoard('chalkblack', base)[0].name, 'Chalk fill')
})

test('every chalk ink swatch has contrast >= 4.5 on the black sheet and on its fill', () => {
  for (const ink of [black.ink, '#f6d365', '#f4a6b8', '#8cc8f0', '#a8e0a0']) {
    assert.ok(contrast(ink, black.sheet) >= 4.5, `${ink} on sheet ${contrast(ink, black.sheet)}`)
    assert.ok(contrast(ink, black.fill) >= 4.5, `${ink} on fill ${contrast(ink, black.fill)}`)
  }
})

test('exports: black board background; Transparent keeps stored colours', () => {
  const opts = { width: 400, height: 300, template: 'blank', backgroundColor: '#ffffff' }
  const svg = sheet.buildSheetSvg([stroke('#202124')], { ...opts, board: 'chalkblack' })
  assert.ok(svg.includes(`fill="${black.sheet}"`))
  assert.ok(svg.includes(black.ink))
  const plain = sheet.buildSheetSvg([stroke('#202124')], { ...opts, transparent: true })
  assert.equal(sheet.buildSheetSvg([stroke('#202124')], { ...opts, board: 'chalkblack', transparent: true }), plain)
})

test('grain applies to both shades, not dark or unknown', () => {
  assert.equal(texture.chalkTextureApplies('chalkblack'), true)
  assert.equal(texture.chalkTextureApplies('chalk'), true)
  assert.equal(texture.chalkTextureApplies('dark'), false)
})

test('palette entries: Chalkboard green and black, both found by "chalk"', () => {
  const cmds = picker.boardCommands('clean', false)
  const g = cmds.find((c) => c.label === 'Board: Chalkboard green')
  const b = cmds.find((c) => c.label === 'Board: Chalkboard black')
  assert.equal(g.shade, 'green')
  assert.equal(b.shade, 'black')
  for (const c of [g, b]) assert.match(`${c.label} ${c.keywords}`.toLowerCase(), /chalk/)
  assert.ok(!picker.boardCommands('chalk', false, 'black').some((c) => /theme/.test(c.label)))
  assert.equal(picker.boardPickerState('chalkblack', true, 'blank', undefined).shade, 'black')
  assert.equal(picker.boardPickerState('chalkblack', true, 'blank', undefined).chalk, true)
  assert.match(read('App.tsx'), /chooseBoardStyle\(command\.style, command\.dark, command\.shade\)/)
})

test('new diagram choice: shade stored, old choices parse as green', () => {
  assert.deepEqual(choice.parseNewDiagramChoice('{"style":"chalk","dark":false,"canvas":"grid"}'), { style: 'chalk', dark: false, canvas: 'grid', shade: 'green' })
  assert.equal(choice.parseNewDiagramChoice('{"style":"chalk","shade":"black","canvas":"grid"}').shade, 'black')
  assert.equal(choice.parseNewDiagramChoice('{"style":"clean","shade":"black"}').shade, 'green')
  assert.equal(choice.newDiagramOptionsFor({ style: 'chalk', dark: false, canvas: 'grid', shade: 'black' }).board, 'chalkblack')
  assert.equal(choice.newDiagramUsesHandFont({ board: 'chalkblack', sketchy: true }), true)
})

test('wiring: shade swatches in the desktop sheet, tablet menu and Library chooser', () => {
  for (const file of ['app/DesktopMenuSheet.tsx', 'app/TopLeftBar.tsx', 'app/HomeScreen.tsx']) assert.match(read(file), /<ChalkShadeSwatches/, file)
  const previews = read('app/BoardPreviews.tsx')
  assert.match(previews, /aria-pressed=\{shade === entry\.id\}/)
  assert.match(previews, /aria-label="Chalkboard shade"/)
  assert.match(read('app/TopLeftBar.tsx'), /touch=\{true\}/)
  const css = read('styles.css')
  assert.match(css, /\.bp-shades\.touch \.bp-shade \{ min-height: 44px/)
  assert.match(css, /canvas-stage\[data-board='chalkblack'\]/)
  assert.match(css, /sheet-layer\[data-board='chalkblack'\]::before/)
})
