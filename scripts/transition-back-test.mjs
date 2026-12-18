// 鍏ㄥ睆杞満鍚庯細杩斿洖閲嶇疆妫€鏌?import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await page.goto('http://127.0.0.1:5173/?skipIntro=1&openCard=0', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1000))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.tree-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 14000))
await page.mouse.move(720, 427)
await page.mouse.down()
await page.mouse.move(500, 440, { steps: 6 })
await page.mouse.move(220, 468, { steps: 8 })
await page.mouse.up()
await page.waitForSelector('.player-overlay.is-ready', { timeout: 8000 })
await new Promise((r) => setTimeout(r, 700))
await page.screenshot({ path: `${OUT}\\ready-page.png` })
await page.click('.player-back')
await new Promise((r) => setTimeout(r, 900))
console.log(
  JSON.stringify(
    await page.evaluate(() => ({
      overlay: document.querySelectorAll('.player-overlay').length,
      boombox: document.querySelectorAll('.tree-boombox').length,
      controls: document.querySelectorAll('.tree-controls').length,
    }))
  )
)
await page.screenshot({ path: `${OUT}\\back-reset.png` })
await browser.close()

