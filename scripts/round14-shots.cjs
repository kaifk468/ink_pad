// Round 14 walk + screenshots: vertical scroll layout, layout switch, page breaks, page pill, print margins, fit width, chalk shades, page sizes in scroll.
// Usage: npx vite preview --port 4319 & node scripts/round14-shots.cjs docs/ui-shots/2026-11-29-r14
const { chromium } = require('playwright')
const out = process.argv[2] || 'docs/ui-shots/2026-11-29-r14'
const base = process.env.INKPAD_URL || 'http://localhost:4319/'
const fs = require('fs'); fs.mkdirSync(out, { recursive: true })
const errors = []
const notes = []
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
const indicator = (page) => page.locator('.page-indicator').first().innerText().catch(() => '?')
async function shot(page, name) { await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${name}.png` }) }
async function openMenu(page) { await page.locator('button[aria-label="Menu"]').click(); await page.waitForTimeout(450) }

async function buildThreePages(page) {
  await mixedDiagram(page)
  await page.locator('button[aria-label="Add page after this one"]').click(); await page.waitForTimeout(400)
  await scribble(page, 500, 400, 40); await scribble(page, 520, 480, 25)
  await page.locator('button[aria-label="Add page after this one"]').click(); await page.waitForTimeout(400)
  await mixedDiagram(page)
  await page.locator('button[aria-label="Previous page"]').click(); await page.locator('button[aria-label="Previous page"]').click(); await page.waitForTimeout(300)
}

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()) })
  await page.addInitScript(() => { if (!localStorage.getItem('inkpad.inputMode')) localStorage.setItem('inkpad.inputMode', 'desktop') })
  await page.goto(base); await page.waitForTimeout(1500)
  await buildThreePages(page)
  notes.push('pages built, indicator ' + (await indicator(page)))

  await palette(page, 'Page layout: Vertical scroll'); await page.keyboard.press('Escape')
  await palette(page, 'Fit width'); await page.keyboard.press('Escape')
  await shot(page, 'scroll-desktop-top')
  // Wheel down through the stack; the active page should follow the view centre.
  await page.mouse.move(720, 450)
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(40) }
  await page.waitForTimeout(150); await shot(page, 'scroll-desktop-page-pill')
  await page.waitForTimeout(800)
  notes.push('after wheel down: ' + (await indicator(page)))
  await shot(page, 'scroll-desktop-break')
  for (let i = 0; i < 20; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(40) }
  await page.waitForTimeout(900)
  notes.push('after more wheel: ' + (await indicator(page)))
  await shot(page, 'scroll-desktop-bottom')
  // Draw near the top of the window (likely on the page above the active one) and check it becomes active.
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(40) }
  await page.waitForTimeout(900)
  const before = await indicator(page)
  await scribble(page, 300, 120, 20)
  notes.push(`pen near top: before ${before}, after ${await indicator(page)}`)
  await shot(page, 'scroll-desktop-wrote-neighbour')
  await page.keyboard.press('Control+z'); await page.waitForTimeout(300)
  await shot(page, 'scroll-desktop-after-undo')

  await openMenu(page)
  await page.locator('.ms-body').evaluate((el) => { const s = el.querySelector('[data-section="page"]'); if (s) s.scrollIntoView({ block: 'start' }) }); await page.waitForTimeout(200)
  await shot(page, 'menu-page-layout-desktop')
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(300)

  // A4 in scroll + print margins
  await palette(page, 'Page size: A4 portrait'); await page.keyboard.press('Escape')
  await palette(page, 'Print margins'); await page.keyboard.press('Escape')
  await palette(page, 'Fit width'); await page.keyboard.press('Escape')
  await shot(page, 'scroll-a4-print-margins-desktop')
  await palette(page, 'Page size: Slide 16:9'); await page.keyboard.press('Escape')
  await palette(page, 'Fit width'); await page.keyboard.press('Escape')
  await shot(page, 'scroll-slide-desktop')
  for (const [name, cmd] of [['chalk-green', 'Board: Chalkboard'], ['chalk-black', 'Board: Chalkboard black']]) {
    await palette(page, cmd); await page.keyboard.press('Escape')
    await palette(page, 'Fit width'); await page.keyboard.press('Escape')
    await shot(page, `scroll-${name}-desktop`)
  }
  await palette(page, 'Page size: Tall'); await page.keyboard.press('Escape')
  await palette(page, 'Fit width'); await page.keyboard.press('Escape')
  await shot(page, 'scroll-tall-chalk-black-desktop')
  // Back to separate pages: no neighbours visible.
  await palette(page, 'Page layout: Separate pages'); await page.keyboard.press('Escape')
  await shot(page, 'separate-after-scroll-desktop')
  await palette(page, 'Page layout: Vertical scroll'); await page.keyboard.press('Escape')
  await palette(page, 'Page size: A4 portrait'); await page.keyboard.press('Escape')
  await palette(page, 'Board: Clean'); await page.keyboard.press('Escape')
  await page.waitForTimeout(1500) // autosave

  // Tablet mode: same diagram after reload.
  await page.evaluate(() => localStorage.setItem('inkpad.inputMode', 'tablet'))
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.reload(); await page.waitForTimeout(1800)
  await shot(page, 'scroll-tablet')
  await page.locator('button[aria-label="Menu"]').click().catch(() => {}); await page.waitForTimeout(500)
  await page.locator('[data-section="page"]').first().scrollIntoViewIfNeeded().catch(() => {})
  await shot(page, 'menu-page-layout-tablet')
  await page.keyboard.press('Escape'); await page.mouse.click(1200, 700); await page.waitForTimeout(300)
  fs.writeFileSync(`${out}/walk-notes.txt`, notes.join('\n') + '\nerrors:\n' + errors.join('\n') + '\n')
  console.log(notes.join('\n')); console.log('errors', errors.length, errors.slice(0, 10))
  await browser.close()
})()
