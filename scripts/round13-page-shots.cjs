// Round 13 screenshots: page size picker, collapsible menu sections, new-diagram page size, one canvas shot per page size.
// Usage: npx vite preview --port 4318 & node scripts/round13-page-shots.cjs docs/ui-shots/2026-11-28-r13
const { chromium } = require('playwright')
const out = process.argv[2] || 'docs/ui-shots/2026-11-28-r13'
const base = process.env.INKPAD_URL || 'http://localhost:4318/'
const fs = require('fs'); fs.mkdirSync(out, { recursive: true })
const errors = []
const PAN_X = Number(process.env.PAN_X ?? 72), PAN_Y = Number(process.env.PAN_Y ?? 72)
async function palette(page, text) {
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250)
  await page.keyboard.type(text, { delay: 8 }); await page.waitForTimeout(350)
  await page.keyboard.press('Enter'); await page.waitForTimeout(500)
}
// A mixed diagram: a template (boxes, arrows, text), a freehand stroke and a rectangle, all inside the first 1000 x 700 units of the sheet.
async function mixedDiagram(page) {
  await palette(page, 'Insert template'); await page.waitForTimeout(400)
  const t = page.locator('[role="dialog"] button').filter({ hasText: /Client/ }).first()
  if (await t.count()) await t.click(); else await page.keyboard.press('Enter')
  await page.waitForTimeout(600); await page.keyboard.press('Escape')
  await page.keyboard.press('p'); await page.waitForTimeout(150)
  const box = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }))
  const x0 = box.w * 0.42, y0 = box.h * 0.78
  await page.mouse.move(x0, y0); await page.mouse.down(); for (let i = 0; i < 30; i++) await page.mouse.move(x0 + i * 6, y0 + Math.sin(i / 3) * 16); await page.mouse.up()
  await page.keyboard.press('v'); await page.keyboard.press('Escape')
}
async function clearAll(page) { await page.keyboard.press('Escape'); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); await page.waitForTimeout(200) }
async function openMenu(page) { await page.locator('button[aria-label="Menu"]').click(); await page.waitForTimeout(450) }
;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()) })
  await page.addInitScript(() => { if (!localStorage.getItem('inkpad.inputMode')) localStorage.setItem('inkpad.inputMode', 'desktop') })
  await page.goto(base); await page.waitForTimeout(1500)
  await mixedDiagram(page)

  // Menus, desktop: Page section with A4 chosen and with a Custom size; then everything folded.
  await palette(page, 'Page size: A4 portrait'); await page.keyboard.press('Escape')
  await openMenu(page)
  await page.screenshot({ path: `${out}/menu-page-section-desktop.png` })
  await page.locator('.ms-body').evaluate((el) => { const s = el.querySelector('[data-section="page"]'); if (s) s.scrollIntoView({ block: 'start' }) }); await page.waitForTimeout(200)
  await page.screenshot({ path: `${out}/menu-page-section-desktop-scrolled.png` })
  for (const id of ['board', 'page', 'preferences']) await page.locator(`.ms-section[data-section="${id}"] .ms-fold`).click()
  await page.waitForTimeout(250)
  await page.locator('.ms-body').evaluate((el) => el.scrollTo(0, 0))
  await page.screenshot({ path: `${out}/menu-collapsed-desktop.png` })
  for (const id of ['board', 'page', 'preferences']) await page.locator(`.ms-section[data-section="${id}"] .ms-fold`).click()
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(300)

  // One shot per page size (desktop): clear, size, a viewport shaped like the page (zoom-out stops where the sheet covers the view, so a portrait page
  // can only be seen whole on a portrait-shaped window), fit, mixed diagram, shot.
  const sizes = [
    ['a4-portrait', 'Page size: A4 portrait', [1240, 1754]], ['a4-landscape', 'Page size: A4 landscape', [1754, 1240]], ['a5', 'Page size: A5 portrait', [874, 1240]], ['letter', 'Page size: Letter portrait', [1275, 1650]],
    ['wide', 'Page size: Wide landscape', [3500, 2000]], ['slide-16x9', 'Page size: Slide 16:9 landscape', [1920, 1080]], ['slide-4x3', 'Page size: Slide 4:3 landscape', [1600, 1200]], ['tall', 'Page size: Tall portrait', [1400, 4200]],
  ]
  const viewFor = ([w, h]) => {
    const maxW = 1440, maxH = 1100
    let k = Math.min(maxW / w, maxH / h)
    return { width: Math.max(640, Math.round(w * k)), height: Math.max(560, Math.round(h * k)) }
  }
  for (const [name, command, dims] of sizes) {
    await page.setViewportSize(viewFor(dims)); await page.waitForTimeout(300)
    await clearAll(page)
    await palette(page, command); await page.keyboard.press('Escape')
    await palette(page, 'Fit page'); await page.keyboard.press('Escape')
    await mixedDiagram(page)
    await palette(page, 'Fit page'); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    // Fit keeps the desk margin, so the page edge is a little off the window; a small wheel pan brings the whole sheet into view.
    const vp = page.viewportSize(); await page.mouse.move(vp.width / 2, vp.height / 2); await page.mouse.wheel(PAN_X, PAN_Y); await page.waitForTimeout(300)
    await page.screenshot({ path: `${out}/page-${name}-desktop.png` })
  }
  await page.setViewportSize({ width: 1000, height: 1000 }); await page.waitForTimeout(300)
  // Custom 1000 x 1000 through the menu fields (palette "Page size: Custom…" opens the menu at the Page section).
  await clearAll(page)
  await palette(page, 'Page size: Custom'); await page.waitForTimeout(600)
  const custom = page.locator('.ms-sheet button', { hasText: /^Custom/ }).first()
  if (await custom.count()) await custom.click()
  await page.waitForTimeout(300)
  const w = page.locator('input[aria-label^="Custom page width"]').first(); const h = page.locator('input[aria-label^="Custom page height"]').first()
  await w.fill('1000'); await w.press('Enter'); await h.fill('1000'); await h.press('Enter'); await page.waitForTimeout(300)
  await page.screenshot({ path: `${out}/menu-page-custom-desktop.png` })
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  await palette(page, 'Fit page'); await page.keyboard.press('Escape')
  await mixedDiagram(page)
  await palette(page, 'Fit page'); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  await page.screenshot({ path: `${out}/page-custom-1000x1000-desktop.png` })

  // Notice when content is outside the chosen size: Wide content on A5.
  await clearAll(page)
  await palette(page, 'Page size: Current'); await page.keyboard.press('Escape')
  await palette(page, 'Fit page'); await page.keyboard.press('Escape')
  await mixedDiagram(page)
  await palette(page, 'Page size: A5 portrait'); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  await openMenu(page)
  await page.locator('.ms-body').evaluate((el) => { const s = el.querySelector('[data-section="page"]'); if (s) s.scrollIntoView({ block: 'start' }) }); await page.waitForTimeout(250)
  await page.screenshot({ path: `${out}/menu-page-notice-desktop.png` })
  // Search finds a row in a folded section and opens it.
  for (const id of ['board', 'page']) await page.locator(`.ms-section[data-section="${id}"] .ms-fold`).click()
  await page.locator('.ms-search input').focus(); await page.keyboard.type('landscape', { delay: 8 }); await page.waitForTimeout(300)
  await page.screenshot({ path: `${out}/menu-search-folded-desktop.png` })
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(300)

  // Tablet mode: a fresh mixed diagram on the standard page, sizes picked from the menu tiles. Menu sections start open (stored state cleared).
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 800, height: 1280 })
  await clearAll(page)
  await palette(page, 'Page size: A4 portrait'); await page.keyboard.press('Escape')
  await palette(page, 'Fit page'); await page.keyboard.press('Escape')
  await mixedDiagram(page); await page.waitForTimeout(1500)
  await page.evaluate(() => { localStorage.setItem('inkpad.inputMode', 'tablet'); localStorage.removeItem('inkpad.menuSections') })
  const reopen = async (width, height) => { await page.setViewportSize({ width, height }); await page.reload(); await page.waitForTimeout(1500) }
  const pick = async (label) => { await page.locator('.menu-panel .pp-tiles button', { hasText: label }).first().click(); await page.waitForTimeout(500) }
  const scrollTo = async (id) => { await page.locator('.menu-panel').evaluate((el, section) => { const s = el.querySelector(`[data-section="${section}"]`); if (s) el.scrollTo(0, s.offsetTop - 8) }, id); await page.waitForTimeout(250) }
  await reopen(1280, 800)
  await openMenu(page)
  await page.screenshot({ path: `${out}/menu-top-tablet.png` })
  await scrollTo('page')
  await page.screenshot({ path: `${out}/menu-page-section-tablet.png` })
  await pick('Custom'); await scrollTo('page')
  await page.screenshot({ path: `${out}/menu-page-custom-tablet.png` })
  await pick('A4'); await scrollTo('page')
  await page.screenshot({ path: `${out}/menu-page-a4-tablet.png` })
  for (const id of ['board', 'page', 'preferences']) await page.locator(`.menu-panel [data-section="${id}"] .menu-fold`).click()
  await page.waitForTimeout(250)
  await page.locator('.menu-panel').evaluate((el) => el.scrollTo(0, 0))
  await page.screenshot({ path: `${out}/menu-collapsed-tablet.png` })
  for (const id of ['board', 'page', 'preferences']) await page.locator(`.menu-panel [data-section="${id}"] .menu-fold`).click()
  await page.keyboard.press('Escape'); await page.waitForTimeout(1500)
  // A4 portrait on a portrait tablet (a landscape window can only show the top of a portrait page).
  const fitTablet = async () => {
    // Tablet: the zoom readout opens the zoom menu; Fit page shows the whole sheet (zoom-out stops where the sheet covers the window).
    await page.locator('.zoom-controls button', { hasText: '%' }).first().click().catch(() => {}); await page.waitForTimeout(300)
    await page.locator('.zoom-menu button', { hasText: 'Fit page' }).first().click().catch(() => {}); await page.waitForTimeout(500)
  }
  await reopen(800, 1280); await fitTablet()
  await page.screenshot({ path: `${out}/page-a4-portrait-tablet.png` })
  await reopen(1280, 800)
  await openMenu(page); await pick('Slide 16:9'); await page.keyboard.press('Escape'); await page.waitForTimeout(1500)
  await reopen(1280, 800); await fitTablet()
  await page.screenshot({ path: `${out}/page-slide-tablet.png` })
  await page.evaluate(() => localStorage.setItem('inkpad.inputMode', 'desktop'))
  await reopen(1440, 900)
  // New-diagram chooser with the page size tiles.
  await palette(page, 'Library').catch(() => {}); await page.waitForTimeout(600)
  const nb = page.locator('button', { hasText: '+ New diagram' }).first()
  if (await nb.count()) {
    await nb.click(); await page.waitForTimeout(400)
    await page.locator('.home-new-chooser button', { hasText: 'A4' }).first().click().catch(() => {})
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${out}/new-diagram-page-size.png` })
    // Create it: tap the Dots canvas tile, then check the new diagram's size in the Page section.
    await page.locator('.home-new-chooser .home-new-canvases button', { hasText: 'Dots' }).first().click().catch(() => {})
    await page.waitForTimeout(900)
    // The new diagram must start with exactly the chosen size (the Page summary of the menu), and the old diagram keeps its own.
    await openMenu(page)
    console.log('new diagram page summary:', await page.locator('.ms-section[data-section="page"] .fold-summary').innerText().catch(() => '(open)'), '|', await page.locator('.ms-section[data-section="page"] .bp-tile.selected').innerText().catch(() => '?'))
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape')
  }
  await page.keyboard.press('Escape')

  console.log(JSON.stringify(errors, null, 1))
  await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
