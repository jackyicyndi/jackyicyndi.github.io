// 开发辅助：用无头浏览器打开公网地址，确认别人看到的就是这个站。
import puppeteer from 'puppeteer-core'

const TARGET = process.argv[2] || 'http://127.0.0.1:5173/'
const OUT = process.argv[3] || 'preview-tunnel.png'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 900 })
page.on('requestfailed', (r) => console.log('FAILED: ' + r.url() + ' ' + r.failure()?.errorText))
page.on('pageerror', (e) => console.log('PAGEERROR: ' + e.message))

const resp = await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 })
console.log('STATUS=' + resp.status())
console.log('TITLE=' + (await page.title()))
await page.waitForSelector('h1', { timeout: 90000 })
console.log('H1=' + (await page.$eval('h1', (el) => el.textContent)))
await page.screenshot({ path: OUT })
await browser.close()
