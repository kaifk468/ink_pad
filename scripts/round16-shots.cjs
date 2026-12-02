// Round 16 walk + screenshots: edge auto-pan, center on page, page list, copy page, deck starter, export page range,
// versions dialog, backup + selective restore. Usage: npx vite preview --port 4320 & node scripts/round16-shots.cjs docs/ui-shots/2026-11-29-r16
const { chromium } = require('playwright')
const out = process.argv[2] || 'docs/ui-shots/2026-11-29-r16'
const base = process.env.INKPAD_URL || 'http://localhost:4320/'
const fs = require('fs'); fs.mkdirSync(out, { recursive: true })
const errors = []; const notes = []
async function palette(page, text) {
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250)
  await page.keyboard.type(text, { delay: 6 }); await page.waitForTimeout(350)
  await page.keyboard.press('Enter'); await page.waitForTimeout(600)
}
async function scribble(page, x0, y0, n = 30) {
  await page.keyboard.press('p'); await page.waitForTimeout(100)
  await page.mouse.move(x0, y0); await page.mouse.down(); for (let i = 0; i < n; i++) await page.mouse.move(x0 + i * 7, y0 + Math.sin(i / 3) * 18); await page.mouse.up()
  await page.keyboard.press('v'); await page.keyboard.press('Escape'); await page.waitForTimeout(150)
}
const indicator = (page) => page.locator('.page-indicator').first().innerText().then((t) => t.replace(/\s+/g, ' ')).catch(() => '?')
async function shot(page, name) { await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${name}.png` }) }
const esc = async (page, n = 2) => { for (let i = 0; i < n; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120) } }
const zoomText = (page) => page.locator('.zoom-controls, [class*="zoom"]').first().innerText().catch(() => '?')

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()) })
  await page.addInitScript(() => { if (!localStorage.getItem('inkpad.inputMode')) localStorage.setItem('inkpad.inputMode', 'desktop') })
  await page.goto(base); await page.waitForTimeout(1500)

  // A box to drag: rectangle tool
  await page.keyboard.press('r'); await page.mouse.move(600, 400); await page.mouse.down(); await page.mouse.move(760, 500, { steps: 6 }); await page.mouse.up()
  await page.keyboard.press('v'); await page.waitForTimeout(200); await page.keyboard.press('Escape')
  await scribble(page, 500, 650)
  const canvasBox = await page.locator('canvas').first().boundingBox()
  notes.push('canvas ' + JSON.stringify(canvasBox))
  // #403 edge auto-pan: press inside the box, drag to the right edge, hold
  const vpBefore = await page.evaluate(() => document.querySelector('.minimap-viewport, [class*="minimap"]')?.getAttribute('style') || '')
  await page.mouse.move(680, 450); await page.mouse.down(); await page.mouse.move(900, 450, { steps: 8 })
  const edgeX = canvasBox.x + canvasBox.width - 10
  await page.mouse.move(edgeX, 450, { steps: 10 }); await page.waitForTimeout(1200)
  await shot(page, 'edge-pan-holding-desktop')
  await page.mouse.up(); await page.waitForTimeout(400)
  const vpAfter = await page.evaluate(() => document.querySelector('.minimap-viewport, [class*="minimap"]')?.getAttribute('style') || '')
  notes.push('edge pan view changed (minimap style differs): ' + (vpBefore !== vpAfter))
  await shot(page, 'edge-pan-dropped-desktop')
  // press-and-hold at the edge without moving must not pan
  await palette(page, 'Fit page'); await esc(page, 1)
  // #411 center on page: select all and center
  await page.keyboard.press('Control+a'); await page.waitForTimeout(200)
  await palette(page, 'Center on page'); await page.waitForTimeout(300)
  await shot(page, 'center-on-page-desktop')
  await page.mouse.click(canvasBox.x + 40, canvasBox.y + canvasBox.height - 40, { button: 'right' }).catch(() => {})
  await page.keyboard.press('Control+a'); await page.waitForTimeout(150)
  await page.mouse.click(720, 450, { button: 'right' }); await page.waitForTimeout(400)
  notes.push('context menu center rows: ' + (await page.locator('text=/Center on page/').count()))
  await shot(page, 'context-menu-center-desktop'); await esc(page, 2)
  // Pages: add pages, name via overview not needed; page list
  await page.locator('button[aria-label="Add page after this one"]').click(); await page.waitForTimeout(400)
  await scribble(page, 500, 400, 20)
  await page.locator('button[aria-label="Add page after this one"]').click(); await page.waitForTimeout(400)
  await scribble(page, 500, 400, 20)
  notes.push('pages: ' + (await indicator(page)))
  await palette(page, 'Insert page list'); await page.waitForTimeout(400)
  await shot(page, 'page-list-desktop'); await esc(page, 1)
  // #408 copy page to a new diagram
  await palette(page, 'Copy page to a new diagram'); await page.waitForTimeout(1500)
  notes.push('copy toast: ' + (await page.locator('text=/Copied to/').count()))
  await shot(page, 'copy-page-toast-desktop')
  await page.locator('.page-indicator').first().click({ button: 'right' }).catch(() => {}); await page.waitForTimeout(300)
  await shot(page, 'page-chip-menu-desktop'); await esc(page, 1)
  // #406 export page range
  await page.locator('button').filter({ hasText: /^\s*Export\s*$/ }).first().click().catch((e) => notes.push('export click ' + e.message)); await page.waitForTimeout(700)
  const pagesInput = page.locator('.export-pages-label input').first()
  notes.push('pages field: ' + (await pagesInput.count()))
  if (await pagesInput.count()) {
    await pagesInput.fill('9'); await page.waitForTimeout(300)
    notes.push('error for 9: ' + (await page.locator('.export-pages-error').innerText().catch(() => 'none')))
    await shot(page, 'export-range-invalid-desktop')
    await pagesInput.fill('2-3'); await page.waitForTimeout(300)
    await shot(page, 'export-range-desktop')
    const pdfTile = page.locator('button').filter({ hasText: /PDF \(pages\)/ }).first()
    if (await pdfTile.count()) {
      const dl = page.waitForEvent('download', { timeout: 20000 }).catch(() => null)
      await pdfTile.click(); const d = await dl
      if (d) { const p = `${out}/range-2-3.pdf`; await d.saveAs(p); const txt = fs.readFileSync(p, 'latin1'); notes.push('pdf pages (2-3): ' + (txt.match(/\/Type\s*\/Page[^s]/g) || []).length) }
      else notes.push('no pdf download')
    }
    // tall PNG with edges, on dark board
  }
  await esc(page, 2)
  await palette(page, 'Board: Chalkboard black'); await esc(page, 1)
  await page.locator('button').filter({ hasText: /^\s*Export\s*$/ }).first().click().catch(() => {}); await page.waitForTimeout(700)
  const tall = page.locator('button').filter({ hasText: /PNG \(all pages/ }).first()
  if (await tall.count()) {
    await page.locator('.export-pages-label input').first().fill('All').catch(() => {})
    const dl = page.waitForEvent('download', { timeout: 30000 }).catch(() => null)
    await tall.click(); const d = await dl
    if (d) { await d.saveAs(`${out}/tall-chalk-black.png`); notes.push('tall png saved') } else notes.push('no tall png download')
  }
  await esc(page, 2)
  await palette(page, 'Board: Clean'); await esc(page, 1)
  // #405 versions: reload so the diagram is opened again (opened snapshot), then open the dialog
  await page.waitForTimeout(2500)
  await page.reload(); await page.waitForTimeout(4000)
  await palette(page, 'Versions'); await page.waitForTimeout(800)
  notes.push('versions rows: ' + (await page.locator('.versions-row').count()) + ', empty: ' + (await page.locator('.versions-empty').count()))
  await shot(page, 'versions-dialog-desktop')
  const openCopy = page.locator('.versions-open').first()
  if (await openCopy.count()) { await openCopy.click(); await page.waitForTimeout(2000); notes.push('after open as copy title: ' + (await page.locator('.doc-title, [class*="title"]').first().innerText().catch(() => '?'))) }
  await shot(page, 'version-copy-open-desktop'); await esc(page, 2)
  // #404 backup then restore with selection
  await palette(page, 'Back up library'); await page.waitForTimeout(600)
  let backupPath = null
  const go = page.locator('button.file-panel-primary').filter({ hasText: /Back up now/ }).first()
  if (await go.count()) {
    const dl = page.waitForEvent('download', { timeout: 30000 }).catch(() => null)
    await go.click(); const d = await dl
    if (d) { backupPath = `${out}/walk-backup.inkpadbackup`; await d.saveAs(backupPath) }
    await page.waitForTimeout(1200)
    await shot(page, 'backup-result-desktop')
  }
  notes.push('backup file: ' + backupPath)
  await esc(page, 2)
  await page.locator('button').filter({ hasText: /^Done$/ }).first().click().catch(() => {})
  if (backupPath) {
    await palette(page, 'Restore from backup'); await page.waitForTimeout(600)
    await page.locator('.backup-dialog input[type="file"]').first().setInputFiles(backupPath).catch((e) => notes.push('setInputFiles ' + e.message))
    await page.waitForTimeout(2500)
    notes.push('restore tree rows: ' + (await page.locator('.backup-tree-row').count()))
    await shot(page, 'restore-preview-desktop')
    await page.locator('button').filter({ hasText: /^None$/ }).first().click().catch(() => {}); await page.waitForTimeout(300)
    notes.push('restore button disabled at none: ' + (await page.locator('button.file-panel-primary').filter({ hasText: /^Restore/ }).first().isDisabled().catch(() => '?')))
    await page.locator('.backup-tree-filter').first().fill('version').catch(() => {}); await page.waitForTimeout(300)
    await shot(page, 'restore-filter-desktop')
    const firstBox = page.locator('.backup-tree-row input[type="checkbox"]').first()
    if (await firstBox.count()) await firstBox.check().catch(() => {})
    await page.waitForTimeout(200)
    notes.push('summary: ' + (await page.locator('text=/diagrams? selected/').first().innerText().catch(() => '?')))
    const restore = page.locator('button.file-panel-primary').filter({ hasText: /^Restore/ }).first()
    if (await restore.count() && !(await restore.isDisabled())) { await restore.click(); await page.waitForTimeout(3000) }
    notes.push('restore report not selected: ' + (await page.locator('text=/not selected/').count()))
    await shot(page, 'restore-report-desktop')
    await page.locator('button').filter({ hasText: /^Done$/ }).first().click().catch(() => {})
  }
  await esc(page, 2)
  // #412 deck starter
  await palette(page, 'New diagram…'); await page.waitForTimeout(900); await page.locator('button').filter({ hasText: /New diagram/ }).first().click().catch(() => {}); await page.waitForTimeout(700)
  notes.push('starter buttons: ' + (await page.locator('.home-new-starter').allInnerTexts()).join(' | '))
  await shot(page, 'chooser-deck-desktop')
  const deck = page.locator('.home-new-starter').filter({ hasText: /Slide deck/ }).first()
  if (await deck.count()) { await deck.click(); await page.waitForTimeout(1500) }
  notes.push('deck diagram: ' + (await indicator(page)))
  await shot(page, 'deck-starter-desktop')
  await page.waitForTimeout(1500)

  // Tablet mode
  await page.evaluate(() => localStorage.setItem('inkpad.inputMode', 'tablet'))
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.reload(); await page.waitForTimeout(1800)
  await shot(page, 'deck-tablet')
  await page.locator('button[aria-label="Menu"]').click().catch(() => {}); await page.waitForTimeout(500)
  notes.push('tablet menu: versions ' + (await page.locator('text=/Versions/').count()) + ', page list ' + (await page.locator('text=/Insert page list/').count()))
  await shot(page, 'menu-tablet')
  const v = page.locator('button, [role="menuitem"]').filter({ hasText: /Versions/ }).first()
  if (await v.count()) { await v.click(); await page.waitForTimeout(800); await shot(page, 'versions-dialog-tablet'); await esc(page, 2) }
  await page.mouse.click(1200, 700); await page.waitForTimeout(300)
  await page.locator('button[aria-label="Page overview"]').click().catch(() => {}); await page.waitForTimeout(800)
  notes.push('overview copy buttons: ' + (await page.locator('.page-tile-copy').count()))
  await shot(page, 'overview-copy-tablet'); await page.keyboard.press('Escape')
  fs.writeFileSync(`${out}/walk-notes.txt`, notes.join('\n') + '\nerrors:\n' + errors.join('\n') + '\n')
  console.log(notes.join('\n')); console.log('errors', errors.length, errors.slice(0, 10))
  await browser.close()
})()
