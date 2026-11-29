// UI round 11 shots: page tiles in the menu (Clean, Chalkboard), scroll page pill, Library, Export menu.
const { chromium } = require('playwright')
const out = process.argv[2] || 'docs/ui-shots/2026-11-29-r11'
const base = process.env.INKPAD_URL || 'http://localhost:4320/'
const errors = []
async function palette(page, text) {
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250)
  await page.keyboard.type(text, { delay: 8 }); await page.waitForTimeout(350)
  await page.keyboard.press('Enter'); await page.waitForTimeout(600)
}
async function shot(page, name) { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${name}.png` }) }
;(async () => {
  const browser = await chromium.launch()
  for (const [w, h] of [[1440, 900], [1024, 700]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push('pageerror ' + e.message))
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()) })
    await page.addInitScript(() => { if (!localStorage.getItem('inkpad.inputMode')) localStorage.setItem('inkpad.inputMode', 'desktop') })
    await page.goto(base); await page.waitForTimeout(1500)
    for (const board of ['Board: Clean', 'Board: Chalkboard green']) {
      const tag = board.replace(/Board: /, '').split(' ')[0]
      await palette(page, board); await page.keyboard.press('Escape')
      await page.locator('button[aria-label="Menu"]').click(); await page.waitForTimeout(450)
      await page.locator('.ms-body input, .ms-search input').first().fill('page'); await page.waitForTimeout(350)
      await shot(page, `${w}-menu-page-${tag}`)
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      await page.locator('button:has-text("Export")').first().click(); await page.waitForTimeout(400)
      await shot(page, `${w}-export-${tag}`); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    }
    await palette(page, 'Board: Clean'); await page.keyboard.press('Escape')
    await palette(page, 'Vertical scroll'); await page.keyboard.press('Escape')
    await palette(page, 'Next page'); await shot(page, `${w}-scroll-pill`)
    await palette(page, 'Open library'); await shot(page, `${w}-library`); await page.keyboard.press('Escape')
    await ctx.close()
  }
  await browser.close()
  console.log('errors', JSON.stringify(errors))
})()
