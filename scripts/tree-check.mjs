// 检查圣诞树页：加载、截图、可选点击
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const QUERY = process.argv[2] || '?skipIntro=1'
const WAIT = Number(process.argv[3] || 12000)

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.log('[error]', m.text().slice(0, 160))
})
const TARGET = QUERY.startsWith('http') ? QUERY : 'http://127.0.0.1:5173/' + QUERY
await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 })
await new Promise((r) => setTimeout(r, 1200))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.tree-root canvas', { timeout: 60000 })
console.log('canvas ready')
await new Promise((r) => setTimeout(r, WAIT))
await page.screenshot({ path: `${OUT}\\tree-shot.png` })
const info = await page.evaluate(() => ({
  buttons: [...document.querySelectorAll('.tree-btn')].map((b) => b.textContent?.trim()),
  title: document.title,
}))
console.log(JSON.stringify(info))
await browser.close()
