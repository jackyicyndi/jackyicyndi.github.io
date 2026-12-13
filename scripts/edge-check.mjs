// 用 Edge 打开线上页面，抓控制台错误和截图
import puppeteer from 'puppeteer-core'

const TARGET = 'https://jackyicyndi.github.io/'
const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\edge-check.png'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
  args: ['--no-sandbox'],
})

const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 800 })

const logs = []
page.on('console', (m) => logs.push(`[console:${m.type()}] ${m.text()}`))
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`))
page.on('requestfailed', (r) => logs.push(`[failed] ${r.url()} :: ${r.failure()?.errorText}`))

const resp = await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 })
console.log('status =', resp?.status())
await new Promise((r) => setTimeout(r, 6000))

const info = await page.evaluate(() => ({
  ua: navigator.userAgent,
  shots: document.querySelectorAll('.shot').length,
  bg: getComputedStyle(document.querySelector('.shot') || document.body).backgroundImage,
  h1: document.querySelector('h1')?.textContent || null,
}))
console.log('info =', JSON.stringify(info, null, 2))
console.log('logs =', logs.length ? logs.join('\n') : '(none)')

await page.screenshot({ path: OUT })
await browser.close()
