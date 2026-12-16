// 真实 GPU 下用截图循环检查“单帧变暗”
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\shot-frames'
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })

const URL = process.argv[2] || 'http://127.0.0.1:5173/?skipIntro=1'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 800 })
await page.goto(URL, { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1200))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.winter-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 10000))

const times = []
for (let i = 0; i < 120; i++) {
  const t0 = performance.now()
  await page.screenshot({ path: `${OUT}\\f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 55 })
  times.push(t0)
}
fs.writeFileSync(`${OUT}\\times.json`, JSON.stringify(times))
console.log('done', times.length)
await browser.close()
