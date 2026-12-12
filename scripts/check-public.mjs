// 开发辅助：用无头浏览器打开页面截图，确认渲染正常。
import puppeteer from 'puppeteer-core'

const TARGET = process.argv[2] || 'http://127.0.0.1:5173/'
const OUT = process.argv[3] || 'shot.png'
const W = Number(process.argv[4] || 1280)
const H = Number(process.argv[5] || 900)
const DELAY = Number(process.argv[6] || 0)

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: W, height: H, isMobile: W < 600, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log('PAGEERROR: ' + e.message))

const resp = await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 })
console.log('STATUS=' + resp.status())
console.log('TITLE=' + (await page.title()))
await page.waitForSelector('h1', { timeout: 30000 })
console.log('H1=' + (await page.$eval('h1', (el) => el.textContent)))

const overflow = await page.evaluate(
  () => document.documentElement.scrollWidth > window.innerWidth + 1,
)
console.log('overflow=' + overflow)

if (DELAY > 0) await new Promise((r) => setTimeout(r, DELAY))

await page.screenshot({ path: OUT })
await browser.close()
