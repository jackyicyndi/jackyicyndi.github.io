// 播放器控件：拟物按钮、指针随进度移动、播完自动暂停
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
await page.goto('http://127.0.0.1:5173/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 900))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.player-overlay', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 2500))
await page.screenshot({ path: `${OUT}\\ctrl-early.png` })
for (let i = 0; i < 2; i++) {
  await page.click('button[aria-label="快进 60 秒"]')
  await new Promise((r) => setTimeout(r, 200))
}
await page.screenshot({ path: `${OUT}\\ctrl-mid.png` })
console.log(
  'times:',
  await page.evaluate(() => [...document.querySelectorAll('.player-times span')].map((s) => s.textContent))
)
// 跳到结尾，观察播完自动暂停
for (let i = 0; i < 4; i++) {
  await page.click('button[aria-label="快进 60 秒"]')
  await new Promise((r) => setTimeout(r, 250))
}
await new Promise((r) => setTimeout(r, 600))
console.log('play button label:', await page.evaluate(() => document.querySelector('.player-btn-play')?.getAttribute('aria-label')))
await page.screenshot({ path: `${OUT}\\ctrl-end.png` })
await browser.close()
