// UI round 10 shots: menu (Clean, Chalkboard), backup + restore dialogs, new-diagram chooser, file panel.
const { chromium } = require('playwright')
const out = process.argv[2] || 'docs/ui-shots/2026-11-29-r10'
const base = process.env.INKPAD_URL || 'http://localhost:4318/'
const errors = []
async function palette(page, text) {
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250)
  await page.keyboard.type(text, { delay: 8 }); await page.waitForTimeout(350)
  await page.keyboard.press('Enter'); await page.waitForTimeout(600)
}
async function shot(page, name) { await page.screenshot({ path: `${out}/${name}.png` }) }
;(async () => {
  const browser = await chromium.launch()
  for (const [w, h] of [[1440, 900], [1024, 700]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push('pageerror ' + e.message))
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()) })
    await page.addInitScript(() => { if (!localStorage.getItem('inkpad.inputMode')) localStorage.setItem('inkpad.inputMode', 'desktop') })
    await page.goto(base); await page.waitForTimeout(1500)
    const s = `${w}`; const tag = (b) => b.replace(/Board: /, '').split(' ')[0]
    for (const board of ['Board: Clean', 'Board: Chalkboard green']) {
      await palette(page, `${board}`); await page.keyboard.press('Escape')
      await page.locator('button[aria-label="Menu"]').click(); await page.waitForTimeout(450)
      await shot(page, `${s}-menu-${tag(board)}`)
      await page.locator('.ms-body').evaluate((el) => el.scrollTo(0, el.scrollHeight)); await page.waitForTimeout(250)
      await shot(page, `${s}-menu-${tag(board)}-bottom`)
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      for (const [cmd, name] of [['Back up library', 'backup'], ['Restore from backup', 'restore']]) {
        await palette(page, cmd); await shot(page, `${s}-${name}-${tag(board)}`); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      }
      await palette(page, 'New diagram'); await shot(page, `${s}-new-${tag(board)}`); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    }
    await ctx.close()
  }
  await browser.close()
  console.log('errors', JSON.stringify(errors))
})()
