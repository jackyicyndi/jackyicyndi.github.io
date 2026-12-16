// 拖动已打开的磁带盒（全屏自由拖动）测试 + 拖动磁带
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

async function open(openCard) {
  await page.goto('http://127.0.0.1:5173/?skipIntro=1' + (openCard ? '&openCard=1' : ''), { waitUntil: 'domcontentloaded' })
  await new Promise((r) => setTimeout(r, 1200))
  await page.evaluate(() => {
    const el = document.querySelector('.pages')
    if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
  })
  await page.waitForSelector('.winter-root canvas', { timeout: 60000 })
  await new Promise((r) => setTimeout(r, 14000))
}

// 1) 拖动盒子（按在右半边内页上）
await open(true)
await page.screenshot({ path: `${OUT}\\dragbox-before.png` })
await page.mouse.move(670, 720)
await page.mouse.down()
await page.mouse.move(760, 620, { steps: 6 })
await page.mouse.move(930, 420, { steps: 10 })
await page.mouse.up()
await new Promise((r) => setTimeout(r, 900))
const offset = await page.evaluate(() => {
  const btn = document.querySelector('.winter-btn')
  return btn ? 'ok' : 'missing'
})
console.log('box drag done', offset)
await page.screenshot({ path: `${OUT}\\dragbox-after.png` })

// 2) 重新加载后拖磁带（小磁带在左半边）
await open(true)
await page.mouse.move(510, 715)
await page.mouse.down()
await page.mouse.move(600, 600, { steps: 6 })
await page.mouse.move(780, 380, { steps: 10 })
await page.mouse.up()
await new Promise((r) => setTimeout(r, 900))
await page.screenshot({ path: `${OUT}\\dragtape-after.png` })
console.log('tape drag done')

await browser.close()
