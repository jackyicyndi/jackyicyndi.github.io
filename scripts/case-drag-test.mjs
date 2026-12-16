// 打开 02 号盒并测试小磁带全局拖动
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
await page.goto('http://127.0.0.1:5173/?skipIntro=1&openCard=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1200))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.tree-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 14000))
await page.screenshot({ path: `${OUT}\\case-before-drag.png` })

// 拖小磁带：从盒子左侧磁带位置拖到右上角
await page.mouse.move(535, 715)
await page.mouse.down()
await page.mouse.move(700, 600, { steps: 6 })
await page.mouse.move(980, 320, { steps: 10 })
await page.mouse.move(1230, 160, { steps: 10 })
await page.mouse.up()
await new Promise((r) => setTimeout(r, 900))
await page.screenshot({ path: `${OUT}\\case-after-drag.png` })
console.log('tape drag done')
await browser.close()
