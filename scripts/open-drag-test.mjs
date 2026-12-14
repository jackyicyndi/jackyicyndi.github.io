// 开盒 + 拖动磁带 测试
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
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
await page.waitForSelector('.winter-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 12000))
await page.screenshot({ path: `${OUT}\\open-before-drag.png` })

// 拖磁带：从盒子里的磁带位置往右上拖
await page.mouse.move(510, 680)
await page.mouse.down()
await page.mouse.move(620, 620, { steps: 8 })
await page.mouse.move(720, 500, { steps: 8 })
await page.mouse.up()
await new Promise((r) => setTimeout(r, 800))
await page.screenshot({ path: `${OUT}\\open-after-drag.png` })
console.log('drag test done')
await browser.close()
