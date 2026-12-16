// 转场测试：拖到左侧收录机 → 散开 → 播放器界面聚拢；同时检查指针/按钮截图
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
await page.screenshot({ path: `${OUT}\\t0-open.png` })

// 拖到左侧收录机
await page.mouse.move(720, 427)
await page.mouse.down()
await page.mouse.move(500, 440, { steps: 6 })
await page.mouse.move(220, 468, { steps: 8 })
await page.screenshot({ path: `${OUT}\\t1-hover.png` })
await page.mouse.up()
await new Promise((r) => setTimeout(r, 150))
await page.screenshot({ path: `${OUT}\\t2-scatter-a.png` })
await new Promise((r) => setTimeout(r, 250))
await page.screenshot({ path: `${OUT}\\t3-scatter-b.png` })
try {
  await page.waitForSelector('.player-overlay', { timeout: 3000 })
  console.log('overlay appeared')
} catch {
  console.log('overlay NOT appeared')
}
await page.screenshot({ path: `${OUT}\\t4-gather-a.png` })
await new Promise((r) => setTimeout(r, 350))
await page.screenshot({ path: `${OUT}\\t5-gather-b.png` })
await new Promise((r) => setTimeout(r, 1000))
await page.screenshot({ path: `${OUT}\\t6-player.png` })
console.log('done')
await browser.close()
