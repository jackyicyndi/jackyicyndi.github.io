// 检查播放器界面的聚拢动画（直接进入播放器）
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto('http://127.0.0.1:5173/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 900))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.player-overlay', { timeout: 60000 })
const t0 = Date.now()
for (const [ms, name] of [
  [0, 'g0'],
  [250, 'g1'],
  [500, 'g2'],
  [900, 'g3'],
]) {
  const wait = ms - (Date.now() - t0)
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  await page.screenshot({ path: `${OUT}\\${name}.png` })
  console.log(name, Date.now() - t0)
}
await browser.close()
