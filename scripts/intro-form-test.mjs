// 开场：观察树和粒子收录机一起成形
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
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 900))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.tree-root canvas', { timeout: 60000 })
const t0 = Date.now()
const shots = [5000, 8000, 11000, 15000, 19000]
for (const ms of shots) {
  const wait = ms - (Date.now() - t0)
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  await page.screenshot({ path: `${OUT}\\intro-${ms}.png` })
  console.log('shot', ms, 'elapsed', Date.now() - t0)
}
await browser.close()
