// Export + backup dialog captures at two desktop sizes, per board style. Usage: npx vite preview --port 4330 & node scripts/round12b-dialog-shots.cjs <outdir> <prefix>
const { chromium } = require('playwright')
const out = process.argv[2]; const prefix = process.argv[3] || 'after'
const base = process.env.INKPAD_URL || 'http://localhost:4330/'
require('fs').mkdirSync(out, { recursive: true })
const errors = []
async function palette(page, text) {
  await page.keyboard.press('Control+k'); await page.waitForTimeout(250)
  await page.keyboard.type(text, { delay: 6 }); await page.waitForTimeout(350)
  await page.keyboard.press('Enter'); await page.waitForTimeout(500)
}
const esc = async (page, n = 2) => { for (let i = 0; i < n; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150) } }
;(async () => {
  const browser = await chromium.launch()
  for (const [w, h] of [[1440, 900], [1024, 700]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push('pageerror ' + e.message))
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()) })
    await page.addInitScript(() => { if (!localStorage.getItem('inkpad.inputMode')) localStorage.setItem('inkpad.inputMode', 'desktop') })
    await page.goto(base); await page.waitForTimeout(1500)
    await page.keyboard.press('p'); await page.mouse.move(300, 300); await page.mouse.down()
    for (let i = 0; i < 30; i++) await page.mouse.move(300 + i * 7, 300 + Math.sin(i / 3) * 18); await page.mouse.up()
    await page.keyboard.press('v'); await page.waitForTimeout(200)
    const tag = `${w}x${h}`
    const dialogs = [
      ['export', async () => { await page.locator('button').filter({ hasText: /^\s*Export\s*$/ }).first().click() }],
      ['backup', () => palette(page, 'Back up library')],
      ['restore', () => palette(page, 'Restore from backup')],
    ]
    for (const board of ['clean', 'chalkboard', 'dark']) {
      if (board !== 'clean') { await palette(page, board === 'dark' ? 'Dark board' : 'Chalkboard'); await esc(page, 1) }
      for (const [name, open] of dialogs) {
        if (board !== 'clean' && name === 'restore') continue
        await open(); await page.waitForTimeout(500)
        const m = await page.evaluate(() => { const d = document.querySelector('[role="dialog"]'); if (!d) return null; const r = d.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight, scrollH: document.documentElement.scrollHeight } })
        console.log(prefix, tag, board, name, JSON.stringify(m))
        await page.screenshot({ path: `${out}/${prefix}-${name}-${board}-${tag}.png` })
        await esc(page, 2)
      }
    }
    await ctx.close()
  }
  await browser.close()
  console.log('errors:', errors.length ? errors : 'none')
})()
