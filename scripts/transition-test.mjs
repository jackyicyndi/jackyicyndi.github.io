// 杞満娴嬭瘯锛氭嫋鍒板乏渚ф敹褰曟満 鈫?鏁ｅ紑 鈫?鎾斁鍣ㄧ晫闈㈣仛鎷紱鍚屾椂妫€鏌ユ寚閽?鎸夐挳鎴浘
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
await page.goto('http://127.0.0.1:5173/?skipIntro=1&openCard=0', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1000))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.tree-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 14000))
await page.screenshot({ path: `${OUT}\\t0-open.png` })

// 鎷栧埌宸︿晶鏀跺綍鏈?await page.mouse.move(720, 427)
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

