// 粒子音量推子：并排在 5 个粒子按键旁，验证显示/拖动/键盘/音量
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
await page.waitForSelector('.player-fader', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 900))

const read = () =>
  page.evaluate(() => {
    const fader = document.querySelector('.player-fader-hit')
    const audio = document.querySelector('audio')
    return {
      aria: fader?.getAttribute('aria-valuenow'),
      volume: audio ? Number((audio.volume || 0).toFixed(3)) : null,
      paused: audio?.paused,
      track: document.querySelector('.player-overlay')?.getAttribute('data-track'),
    }
  })

const rects = await page.evaluate(() => {
  const rect = (s) => {
    const el = document.querySelector(s)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right) }
  }
  return {
    keys: rect('.player-keys'),
    fader: rect('.player-fader'),
    row: rect('.player-button-row'),
    controls: rect('.player-controls'),
    stage: rect('.player-stage'),
  }
})
console.log('rects', JSON.stringify(rects))
console.log('initial', await read())
await page.screenshot({ path: 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\particle-fader-desktop.png' })

const rect = await page.evaluate(() => {
  const el = document.querySelector('.player-fader-hit')
  const r = el.getBoundingClientRect()
  return { x: r.x + r.width / 2, top: r.y, height: r.height, bottom: r.bottom }
})

await page.mouse.click(rect.x, rect.top + rect.height * 0.25)
await new Promise((r) => setTimeout(r, 400))
console.log('after click 25%', await read())
await page.screenshot({ path: 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\particle-fader-75.png' })

await page.mouse.move(rect.x, rect.top + rect.height * 0.25)
await page.mouse.down()
await page.mouse.move(rect.x, rect.bottom - 2, { steps: 10 })
await page.mouse.up()
await new Promise((r) => setTimeout(r, 300))
console.log('after drag bottom', await read())

await page.focus('.player-fader-hit')
await page.keyboard.press('End')
await new Promise((r) => setTimeout(r, 200))
console.log('after End', await read())
await page.keyboard.press('PageDown')
await new Promise((r) => setTimeout(r, 200))
console.log('after PageDown', await read())
await page.keyboard.press('Home')
await new Promise((r) => setTimeout(r, 200))
console.log('after Home', await read())

await browser.close()
