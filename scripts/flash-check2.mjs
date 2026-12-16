// 检测不同状态下是否有亮度爆闪
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const ROOT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\flash-frames'
fs.rmSync(ROOT, { recursive: true, force: true })
fs.mkdirSync(ROOT, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 800 })
page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
const errs = []
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text().slice(0, 160))
})

async function capture(tag, count, delay) {
  const dir = `${ROOT}\\${tag}`
  fs.mkdirSync(dir, { recursive: true })
  for (let i = 0; i < count; i++) {
    await page.screenshot({ path: `${dir}\\f${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 60 })
    await new Promise((r) => setTimeout(r, delay))
  }
  console.log('captured', tag)
}

async function openTree(query) {
  await page.goto('http://127.0.0.1:5173/' + query, { waitUntil: 'domcontentloaded' })
  await new Promise((r) => setTimeout(r, 1200))
  await page.evaluate(() => {
    const el = document.querySelector('.pages')
    if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
  })
  await page.waitForSelector('.winter-root canvas', { timeout: 60000 })
}

// A 开场动画
await openTree('')
await capture('intro', 40, 140)

// B 开盒状态
await openTree('?skipIntro=1&openCard=1')
await new Promise((r) => setTimeout(r, 9000))
await capture('open', 40, 140)

// C 缩小到最远再放大
await openTree('?skipIntro=1')
await new Promise((r) => setTimeout(r, 9000))
// 点 6 次放大
for (let i = 0; i < 6; i++) await page.mouse.click(1183, 667)
await new Promise((r) => setTimeout(r, 500))
await capture('zoomin', 30, 140)

console.log('console errors:', errs.slice(0, 5))
await browser.close()
