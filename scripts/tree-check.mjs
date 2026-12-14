// 圣诞树页检查：翻页、盒子数量、拖动、帧率
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message))
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.tapeCase')
await new Promise((r) => setTimeout(r, 1500))

await page.screenshot({ path: `${OUT}\\tree-page1.png` })

// 翻到第二页
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await new Promise((r) => setTimeout(r, 1800))
await page.screenshot({ path: `${OUT}\\tree-page2.png` })

const stats = await page.evaluate(async () => {
  const cases = [...document.querySelectorAll('.tapeCase')]
  const stage = document.querySelector('.tree-stage')
  const rect = stage?.getBoundingClientRect()

  // 帧率采样
  const frames = []
  let last = performance.now()
  await new Promise((resolve) => {
    let n = 0
    const loop = (t) => {
      frames.push(t - last)
      last = t
      if (++n < 90) requestAnimationFrame(loop)
      else resolve()
    }
    requestAnimationFrame(loop)
  })
  frames.shift()
  const avg = frames.reduce((a, b) => a + b, 0) / frames.length
  const worst = Math.max(...frames)

  return {
    cases: cases.length,
    stage: rect ? { w: Math.round(rect.width), h: Math.round(rect.height) } : null,
    firstTransform: cases[0]?.style.transform,
    avgFrameMs: Math.round(avg * 100) / 100,
    worstFrameMs: Math.round(worst * 100) / 100,
  }
})
console.log(JSON.stringify(stats, null, 2))

// 拖第 1 个盒子
const dragged = await page.evaluate(() => {
  const el = document.querySelector('.tapeCase')
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, before: el.style.transform }
})
await page.mouse.move(dragged.x, dragged.y)
await page.mouse.down()
await page.mouse.move(dragged.x + 160, dragged.y + 90, { steps: 6 })
await page.mouse.up()
await new Promise((r) => setTimeout(r, 300))
const after = await page.evaluate(() => document.querySelector('.tapeCase').style.transform)
console.log('drag before:', dragged.before)
console.log('drag after :', after)

await page.screenshot({ path: `${OUT}\\tree-dragged.png` })
await browser.close()
