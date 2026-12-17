// 粒子进度条：样式、点击/拖动跳转、页面不出现原生滑块
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: [
    '--no-sandbox',
    '--use-angle=d3d11',
    '--ignore-gpu-blocklist',
    '--enable-gpu',
    '--autoplay-policy=no-user-gesture-required',
    '--mute-audio',
  ],
  defaultViewport: { width: 1440, height: 900 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await page.goto('http://127.0.0.1:5173/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1000))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.player-overlay.is-ready', { timeout: 60000 })
await page.waitForSelector('.player-progress-particles', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 900))

const read = () =>
  page.evaluate(() => {
    const a = document.querySelector('audio')
    const input = document.querySelector('.player-progress')
    return {
      current: a ? Number((a.currentTime || 0).toFixed(2)) : null,
      duration: a ? Number((a.duration || 0).toFixed(2)) : null,
      paused: a?.paused,
      value: input ? Number(input.value) : null,
      canvas: !!document.querySelector('.player-progress-particles'),
      rect: (() => {
        const r = document.querySelector('.player-progress-surface')?.getBoundingClientRect()
        return r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null
      })(),
    }
  })

console.log('initial', await read())
const rect = await page.evaluate(() => {
  const r = document.querySelector('.player-progress').getBoundingClientRect()
  return { x: r.x, y: r.y + r.height / 2, width: r.width, height: r.height }
})

await page.mouse.click(rect.x + rect.width * 0.25, rect.y)
await new Promise((r) => setTimeout(r, 500))
console.log('click 25%', await read())
await page.screenshot({ path: 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\particle-progress-25.png' })

await page.mouse.move(rect.x + rect.width * 0.25, rect.y)
await page.mouse.down()
await page.mouse.move(rect.x + rect.width * 0.75, rect.y, { steps: 10 })
await page.mouse.up()
await new Promise((r) => setTimeout(r, 500))
console.log('drag 75%', await read())
await page.screenshot({ path: 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\particle-progress-75.png' })

await browser.close()
