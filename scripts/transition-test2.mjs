// 鍏ㄥ睆鏁ｅ紑 鈫?婊″睆鑱氭嫝杞満娴嬭瘯
import puppeteer from 'puppeteer-core'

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
await new Promise((r) => setTimeout(r, 250))
await page.screenshot({ path: `${OUT}\\full-scatter-1.png` })
await new Promise((r) => setTimeout(r, 300))
await page.screenshot({ path: `${OUT}\\full-scatter-2.png` })
try {
  await page.waitForSelector('.player-overlay', { timeout: 3000 })
  console.log('overlay appeared, ready?', await page.evaluate(() => document.querySelector('.player-overlay')?.className))
} catch {
  console.log('overlay NOT appeared')
}
await new Promise((r) => setTimeout(r, 350))
await page.screenshot({ path: `${OUT}\\full-gather-1.png` })
await new Promise((r) => setTimeout(r, 450))
await page.screenshot({ path: `${OUT}\\full-gather-2.png` })
await new Promise((r) => setTimeout(r, 500))
await page.screenshot({ path: `${OUT}\\full-gather-3.png` })
try {
  await page.waitForSelector('.player-overlay.is-ready', { timeout: 4000 })
  console.log('player ready')
} catch {
  console.log('player NOT ready')
}
await new Promise((r) => setTimeout(r, 500))
await page.screenshot({ path: `${OUT}\\full-ready.png` })
await browser.close()

