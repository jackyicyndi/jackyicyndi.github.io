// 缩放/滚轮/点击测试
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
await page.goto('http://127.0.0.1:5173/?skipIntro=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1200))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.winter-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 12000))
await page.screenshot({ path: `${OUT}\\zoom-before.png` })

// 点 4 次放大
for (let i = 0; i < 4; i++) {
  await page.mouse.click(1343, 767)
  await new Promise((r) => setTimeout(r, 250))
}
await new Promise((r) => setTimeout(r, 600))
await page.screenshot({ path: `${OUT}\\zoom-in.png` })

// 滚轮往上滚，应该翻回照片墙
await page.mouse.move(720, 450)
await page.mouse.wheel({ deltaY: -600 })
await new Promise((r) => setTimeout(r, 900))
const scrollTop = await page.evaluate(() => document.querySelector('.pages')?.scrollTop ?? -1)
console.log('after wheel up, pages.scrollTop =', scrollTop)
await page.screenshot({ path: `${OUT}\\zoom-after-wheel.png` })

await browser.close()
