// Round 15 walk + screenshots: insert page before, go to page, scroll-layout right-click and label rename, lane tints on every board,
// backup reminder in both menus, notebook starters, export tiles. Usage: npx vite preview --port 4320 & node scripts/round15-shots.cjs docs/ui-shots/2026-11-29-r15
const { chromium } = require('playwright')
const out = process.argv[2] || 'docs/ui-shots/2026-11-29-r15'
const base = process.env.INKPAD_URL || 'http://localhost:4320/'
const fs = require('fs'); fs.mkdirSync(out, { recursive: true })
const errors = []; const notes = []
async function palette(page, text) {
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250)
  await page.keyboard.type(text, { delay: 6 }); await page.waitForTimeout(350)
  await page.keyboard.press('Enter'); await page.waitForTimeout(500)
}
async function scribble(page, x0, y0, n = 30) {
  await page.keyboard.press('p'); await page.waitForTimeout(100)
  await page.mouse.move(x0, y0); await page.mouse.down(); for (let i = 0; i < n; i++) await page.mouse.move(x0 + i * 7, y0 + Math.sin(i / 3) * 18); await page.mouse.up()
  await page.keyboard.press('v'); await page.keyboard.press('Escape'); await page.waitForTimeout(150)
}
async function mixedDiagram(page) {
  await palette(page, 'Insert template'); await page.waitForTimeout(400)
  const t = page.locator('[role="dialog"] button').filter({ hasText: /Client/ }).first()
  if (await t.count()) await t.click(); else await page.keyboard.press('Enter')
  await page.waitForTimeout(600); await page.keyboard.press('Escape')
  const box = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }))
  await scribble(page, box.w * 0.42, box.h * 0.7)
}
const indicator = (page) => page.locator('.page-indicator').first().innerText().then((t) => t.replace(/\s+/g, ' ')).catch(() => '?')
async function shot(page, name) { await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${name}.png` }) }
async function openMenu(page) { await page.locator('button[aria-label="Menu"]').click(); await page.waitForTimeout(450) }
const esc = async (page, n = 2) => { for (let i = 0; i < n; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120) } }

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()) })
  await page.addInitScript(() => { if (!localStorage.getItem('inkpad.inputMode')) localStorage.setItem('inkpad.inputMode', 'desktop') })
  await page.goto(base); await page.waitForTimeout(1500)
  await mixedDiagram(page)
  await page.locator('button[aria-label="Add page after this one"]').click(); await page.waitForTimeout(400)
  await scribble(page, 500, 400, 40)
  notes.push('two pages: ' + (await indicator(page)))
  // #375 insert before (palette)
  await palette(page, 'Insert page before this one'); await esc(page, 1)
  notes.push('after insert before: ' + (await indicator(page)))
  await shot(page, 'insert-before-desktop')
  // #376 go to page
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250); await page.keyboard.type('go to page 3', { delay: 6 }); await page.waitForTimeout(400)
  await shot(page, 'palette-go-to-page')
  await page.keyboard.press('Enter'); await page.waitForTimeout(500)
  notes.push('after go to page 3: ' + (await indicator(page)))
  // Page chip right-click menu
  await page.locator('.page-indicator').first().click({ button: 'right' }).catch((e) => notes.push('chip right-click failed ' + e.message)); await page.waitForTimeout(300)
  await shot(page, 'page-chip-menu-desktop'); await esc(page, 1)
  // Overview with insert before
  await page.locator('button[aria-label="Page overview"]').click(); await page.waitForTimeout(700)
  await shot(page, 'overview-insert-before-desktop'); await esc(page, 1)
  // Scroll layout: right-click on neighbour page, double-click a page label
  await palette(page, 'Page layout: Vertical scroll'); await esc(page, 1)
  await palette(page, 'Fit width'); await esc(page, 1)
  await page.mouse.move(720, 450); for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(40) }
  await page.waitForTimeout(900)
  for (let i = 0; i < 2; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(40) }
  await page.waitForTimeout(900)
  const labels = await page.locator('.page-break-label').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent, x: r.x + r.width / 2, y: r.y + r.height / 2, vis: r.y > 90 && r.y < innerHeight - 120 } }))
  notes.push('labels ' + JSON.stringify(labels))
  const vis = labels.filter((l) => l.vis)
  if (vis.length) {
    await page.mouse.dblclick(vis[0].x, vis[0].y); await page.waitForTimeout(400)
    const input = page.locator('.inline-rename input, input.inline-rename').first()
    notes.push('rename field open: ' + (await input.count()))
    await shot(page, 'scroll-label-rename-desktop')
    if (await input.count()) { await input.fill('Deep dive'); await page.keyboard.press('Enter'); await page.waitForTimeout(400) }
    notes.push('labels after rename ' + JSON.stringify(await page.locator('.page-break-label').allInnerTexts()))
  }
  const before = await indicator(page)
  await page.mouse.click(720, 140, { button: 'right' }); await page.waitForTimeout(500)
  notes.push(`right-click near top: before ${before}, after ${await indicator(page)}, menu ${await page.locator('.canvas-context-menu').count()}`)
  await shot(page, 'scroll-right-click-neighbour'); await esc(page, 1)
  // Export dialog tiles
  await page.locator('button').filter({ hasText: /^\s*Export\s*$/ }).first().click().catch((e) => notes.push('export click ' + e.message)); await page.waitForTimeout(700)
  notes.push('tall png tile: ' + (await page.locator('text=PNG (all pages').count()) + ', page numbers switch: ' + (await page.locator('text=/Page numbers/').count()))
  await shot(page, 'export-dialog-desktop'); await esc(page, 2)
  // Lanes + tints on each board
  await palette(page, 'Page layout: Separate pages'); await esc(page, 1)
  await palette(page, 'Canvas: Lanes'); await esc(page, 1)
  await openMenu(page)
  const tintOn = page.locator('[aria-label="Tint lanes"] button').filter({ hasText: /On/ }).first()
  notes.push('tint control: ' + (await tintOn.count()))
  if (await tintOn.count()) { await tintOn.scrollIntoViewIfNeeded(); await tintOn.click(); await page.waitForTimeout(300) }
  await shot(page, 'menu-lanes-tint-desktop'); await esc(page, 2)
  for (const [name, cmd] of [['clean', 'Board: Clean'], ['dark', 'Board: Dark'], ['chalk-green', 'Board: Chalkboard'], ['chalk-black', 'Board: Chalkboard black']]) {
    await palette(page, cmd); await esc(page, 1)
    await palette(page, 'Fit page'); await esc(page, 1)
    await shot(page, `lanes-tint-${name}-desktop`)
  }
  await palette(page, 'Board: Clean'); await esc(page, 1)
  // Backup reminder in the desktop menu
  await openMenu(page)
  notes.push('reminder rows desktop: ' + (await page.locator('text=/Never backed up|Last backup/').count()) + ', dot: ' + (await page.locator('.menu-backup-dot, [class*="reminder-dot"], [class*="backup-dot"]').count()))
  await shot(page, 'menu-backup-reminder-desktop'); await esc(page, 2)
  // New-diagram chooser notebook row
  await palette(page, 'New diagram…'); await page.waitForTimeout(900); await page.locator('button').filter({ hasText: /New diagram/ }).first().click().catch(() => {}); await page.waitForTimeout(700)
  notes.push('starter buttons: ' + (await page.locator('.home-new-starter').count()))
  await shot(page, 'chooser-notebook-desktop')
  const interview = page.locator('.home-new-starter').filter({ hasText: /Interview/ }).first()
  if (await interview.count()) { await interview.click(); await page.waitForTimeout(1500) }
  notes.push('interview diagram: ' + (await indicator(page)))
  await shot(page, 'interview-starter-desktop')
  await page.locator('button[aria-label="Page overview"]').click().catch(() => {}); await page.waitForTimeout(800)
  await shot(page, 'interview-overview-desktop'); await esc(page, 1)
  await palette(page, 'New diagram…'); await page.waitForTimeout(900); await page.locator('button').filter({ hasText: /New diagram/ }).first().click().catch(() => {}); await page.waitForTimeout(700)
  const study = page.locator('.home-new-starter').filter({ hasText: /Study/ }).first()
  if (await study.count()) { await study.click(); await page.waitForTimeout(1500) }
  await shot(page, 'study-starter-desktop')
  await page.waitForTimeout(1500)

  // Tablet mode
  await page.evaluate(() => localStorage.setItem('inkpad.inputMode', 'tablet'))
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.reload(); await page.waitForTimeout(1800)
  await shot(page, 'study-tablet')
  await page.locator('button[aria-label="Menu"]').click().catch(() => {}); await page.waitForTimeout(500)
  notes.push('reminder rows tablet: ' + (await page.locator('text=/Never backed up|Last backup/').count()))
  await shot(page, 'menu-backup-reminder-tablet')
  await page.keyboard.press('Escape'); await page.mouse.click(1200, 700); await page.waitForTimeout(300)
  await page.locator('button[aria-label="Page overview"]').click().catch(() => {}); await page.waitForTimeout(800)
  await shot(page, 'overview-insert-before-tablet'); await page.keyboard.press('Escape')
  fs.writeFileSync(`${out}/walk-notes.txt`, notes.join('\n') + '\nerrors:\n' + errors.join('\n') + '\n')
  console.log(notes.join('\n')); console.log('errors', errors.length, errors.slice(0, 10))
  await browser.close()
})()
