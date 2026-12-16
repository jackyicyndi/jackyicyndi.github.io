// 端到端：开盒保持旋转 → 拖磁带到树底收录机 → 进入播放器 → 返回重置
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
await new Promise((r) => setTimeout(r, 1000))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.tree-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 14000))
await page.screenshot({ path: `${OUT}\\drop-open-1.png` })
await new Promise((r) => setTimeout(r, 2500))
await page.screenshot({ path: `${OUT}\\drop-open-2.png` })

// 拖小磁带（盒子中间）到树底收录机
await page.mouse.move(720, 427)
await page.mouse.down()
await page.mouse.move(715, 520, { steps: 6 })
await page.mouse.move(712, 650, { steps: 8 })
await page.mouse.move(712, 790, { steps: 8 })
await page.mouse.up()

let entered = false
try {
  await page.waitForSelector('.player-overlay', { timeout: 4000 })
  entered = true
} catch {}
console.log('entered player:', entered)
if (entered) {
  await new Promise((r) => setTimeout(r, 2500))
  await page.screenshot({ path: `${OUT}\\drop-player.png` })
  await page.click('.player-back')
  await new Promise((r) => setTimeout(r, 1200))
  await page.screenshot({ path: `${OUT}\\drop-back.png` })
  console.log('overlay after back:', (await page.$$('.player-overlay')).length)
}
await browser.close()
