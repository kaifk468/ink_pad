// Round 13 (#332): Chalkboard green and black shades, desktop and tablet, mixed diagram.
// Usage: npx vite preview --port 4317 &  node scripts/round13-chalk-shots.cjs docs/ui-shots/2026-11-28-r13
const { chromium } = require('playwright')
const fs = require('fs')
const out = process.argv[2] || 'docs/ui-shots/2026-11-28-r13'
const base = process.argv[3] || 'http://localhost:4317/'
fs.mkdirSync(out, { recursive: true })
const errors = []

async function palette(page, text) {
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250)
  await page.keyboard.type(text, { delay: 8 }); await page.waitForTimeout(350)
  await page.keyboard.press('Enter'); await page.waitForTimeout(500)
}

async function mixed(page) {
  await palette(page, 'Insert template'); await page.waitForTimeout(400)
  const t = page.locator('[role="dialog"] button').filter({ hasText: /Client/ }).first()
  if (await t.count()) await t.click(); else await page.keyboard.press('Enter')
  await page.waitForTimeout(600); await page.keyboard.press('Escape')
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250); await page.keyboard.type('Logo: Apache Kafka', { delay: 8 }); await page.waitForTimeout(600); await page.keyboard.press('Enter'); await page.waitForTimeout(600)
  await page.keyboard.press('Escape')
  await page.keyboard.press('p'); await page.waitForTimeout(200)
  await page.mouse.move(300, 740); await page.mouse.down()
  for (let i = 0; i < 30; i++) await page.mouse.move(300 + i * 8, 740 + Math.sin(i / 3) * 20)
  await page.mouse.up()
  await page.keyboard.press('v'); await page.keyboard.press('Escape')
}

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()) })
  await page.addInitScript(() => { if (!localStorage.getItem('inkpad.inputMode')) localStorage.setItem('inkpad.inputMode', 'desktop') })
  await page.goto(base); await page.waitForTimeout(1500)
  await mixed(page)

  await palette(page, 'Board: Chalkboard green'); await page.keyboard.press('Escape')
  await page.screenshot({ path: `${out}/chalk-green-desktop.png` })
  await palette(page, 'Board: Chalkboard black'); await page.keyboard.press('Escape')
  await page.screenshot({ path: `${out}/chalk-black-desktop.png` })
  await page.locator('button[aria-label="Menu"]').click(); await page.waitForTimeout(500)
  const board = page.locator('[data-section="board"]').first()
  if (await board.count()) await board.scrollIntoViewIfNeeded()
  await page.screenshot({ path: `${out}/menu-shade-swatches-desktop.png` })
  await page.keyboard.press('Escape'); await page.waitForTimeout(300)

  // tablet: the same diagram
  await page.evaluate(() => localStorage.setItem('inkpad.inputMode', 'tablet'))
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.reload(); await page.waitForTimeout(1500)
  await page.screenshot({ path: `${out}/chalk-black-tablet.png` })
  await page.locator('button[aria-label="Menu"]').click(); await page.waitForTimeout(400)
  const swatches = page.locator('.menu-panel [aria-label="Chalkboard shade"]').first()
  if (await swatches.count()) await swatches.scrollIntoViewIfNeeded()
  await page.screenshot({ path: `${out}/menu-shade-swatches-tablet.png` })
  const green = page.locator('.menu-panel .bp-shade', { hasText: 'Green' }).first()
  if (await green.count()) { await green.click(); await page.waitForTimeout(300) }
  await page.mouse.click(900, 700); await page.waitForTimeout(300)
  await page.screenshot({ path: `${out}/chalk-green-tablet.png` })
  console.log(JSON.stringify(errors, null, 1))
  await browser.close()
})()
