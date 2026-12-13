// 性能与循环检查：DOM 数量、帧间隔、偏移范围
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.shot')
await new Promise((r) => setTimeout(r, 1200))

const stats = await page.evaluate(async () => {
  const shots = document.querySelectorAll('.shot')
  const strips = [...document.querySelectorAll('.strip')]

  // 采样 2 秒的帧间隔
  const frames = []
  let last = performance.now()
  await new Promise((resolve) => {
    let n = 0
    const loop = (t) => {
      frames.push(t - last)
      last = t
      if (++n < 120) requestAnimationFrame(loop)
      else resolve()
    }
    requestAnimationFrame(loop)
  })
  frames.shift()
  const avg = frames.reduce((a, b) => a + b, 0) / frames.length
  const worst = Math.max(...frames)

  return {
    shots: shots.length,
    rows: strips.length,
    transforms: strips.map((s) => Math.round(new DOMMatrixReadOnly(getComputedStyle(s).transform).m41)),
    avgFrameMs: Math.round(avg * 100) / 100,
    worstFrameMs: Math.round(worst * 100) / 100,
  }
})

console.log(JSON.stringify(stats, null, 2))
await browser.close()
