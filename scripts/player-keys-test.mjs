// 验证粒子按键点击：暂停/播放、±15s、±60s、播完自动暂停
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
  defaultViewport: { width: 1440, height: 900 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await page.goto('http://127.0.0.1:5173/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 900))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.player-overlay', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 2500))
const readTime = () =>
  page.evaluate(() => document.querySelector('.player-times span')?.textContent || '')
console.log('start', await readTime())
await page.click('button[aria-label="播放或暂停"]') // pause
const pausedAt = await readTime()
await new Promise((r) => setTimeout(r, 800))
console.log('paused at', pausedAt, '->', await readTime())
await page.click('button[aria-label="播放或暂停"]') // play
await new Promise((r) => setTimeout(r, 800))
console.log('resumed ->', await readTime())
await page.click('button[aria-label="快进 15 秒"]')
console.log('after +15 ->', await readTime())
await page.click('button[aria-label="快退 60 秒"]')
console.log('after -60 ->', await readTime())
for (let i = 0; i < 5; i++) await page.click('button[aria-label="快进 60 秒"]')
await new Promise((r) => setTimeout(r, 700))
console.log('near end ->', await readTime())
await browser.close()
