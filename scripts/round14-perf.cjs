// Round 14 perf check: same heavy 3-page diagram, Raw stroke mode, ?debug=on; long mouse pen strokes in Separate pages vs Vertical scroll
// (with a neighbour page in view). Reads the "last stroke" frame readout and the page redraw readout. Headless Chromium, not a tablet.
// Usage: npx vite preview --port 4319 & node scripts/round14-perf.cjs
const { chromium } = require('playwright')
const base = (process.env.INKPAD_URL || 'http://localhost:4319/') + '?debug=on'
async function palette(page, text) { await page.keyboard.press('Control+k'); await page.waitForTimeout(250); await page.keyboard.type(text, { delay: 5 }); await page.waitForTimeout(300); await page.keyboard.press('Enter'); await page.waitForTimeout(400); await page.keyboard.press('Escape') }
async function stroke(page, x0, y0, n, dy = 0) {
  await page.mouse.move(x0, y0); await page.mouse.down()
  for (let i = 0; i < n; i++) { await page.mouse.move(x0 + (i % 100) * 8, y0 + Math.sin(i / 5) * 30 + dy * Math.floor(i / 100)); }
  await page.mouse.up(); await page.waitForTimeout(120)
}
async function fill(page) {
  await page.keyboard.press('p')
  for (let r = 0; r < 12; r++) await stroke(page, 150, 90 + r * 55, 150)
}
;(async () => {
  const browser = await chromium.launch()
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  await page.addInitScript(() => { localStorage.setItem('inkpad.inputMode', 'desktop'); localStorage.setItem('inkpad.strokeDisplayMode', 'raw') })
  await page.goto(base); await page.waitForTimeout(1500)
  await fill(page)
  for (let p = 0; p < 2; p++) { await page.locator('button[aria-label="Add page after this one"]').click(); await page.waitForTimeout(300); await fill(page) }
  await page.locator('button[aria-label="Previous page"]').click(); await page.waitForTimeout(300)
  const readouts = () => page.evaluate(() => [...document.querySelectorAll('.draw-readout')].map((e) => e.textContent).join(' | '))
  const run = async (label) => {
    await palette(page, 'Fit width'); await page.keyboard.press('p')
    await page.mouse.move(720, 450); await page.mouse.wheel(0, 300); await page.waitForTimeout(900)
    const lines = []
    for (let k = 0; k < 4; k++) { await stroke(page, 200, 300 + k * 40, 300); lines.push((await readouts()).match(/last stroke:[^|]*/)?.[0]) }
    for (let k = 0; k < 3; k++) await page.keyboard.press('Control+z')
    await page.mouse.wheel(0, -300); await page.waitForTimeout(900)
    console.log(`== ${label}\n` + lines.join('\n') + '\n' + ((await readouts()).match(/page redraw[^|]*/)?.[0] ?? ''))
  }
  await run('Separate pages')
  await palette(page, 'Page layout: Vertical scroll')
  await run('Vertical scroll')
  await browser.close()
})()
