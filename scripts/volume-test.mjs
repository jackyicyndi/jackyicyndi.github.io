// 验证播放器音量推子：显示、拖动、键盘、音量生效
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
await page.waitForSelector('.vol-fader', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 800))

const read = () =>
  page.evaluate(() => {
    const fader = document.querySelector('.vol-fader')
    const audio = document.querySelector('audio')
    return {
      aria: fader?.getAttribute('aria-valuenow'),
      volume: audio ? Number((audio.volume || 0).toFixed(3)) : null,
      paused: audio?.paused,
      track: document.querySelector('.player-overlay')?.getAttribute('data-track'),
    }
  })

console.log('initial', await read())
await page.screenshot({ path: 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\volume-desktop.png' })

const rect = await page.evaluate(() => {
  const el = document.querySelector('.vol-fader-travel')
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: r.x + r.width / 2, top: r.top, height: r.height, bottom: r.bottom }
})
if (!rect) throw new Error('no fader travel rect')

// 点击轨道 25% 高度（从上往下）：期望音量约 75%
await page.mouse.click(rect.x, rect.top + rect.height * 0.25)
await new Promise((r) => setTimeout(r, 300))
console.log('after click 25%', await read())

// 拖到接近底部
await page.mouse.move(rect.x, rect.top + rect.height * 0.25)
await page.mouse.down()
await page.mouse.move(rect.x, rect.bottom - 2, { steps: 8 })
await page.mouse.up()
await new Promise((r) => setTimeout(r, 300))
console.log('after drag bottom', await read())

// 键盘
await page.focus('.vol-fader')
await page.keyboard.press('End')
await new Promise((r) => setTimeout(r, 200))
console.log('after End', await read())
await page.keyboard.press('PageDown')
await new Promise((r) => setTimeout(r, 200))
console.log('after PageDown', await read())
await page.keyboard.press('Home')
await new Promise((r) => setTimeout(r, 200))
console.log('after Home', await read())
await page.keyboard.press('ArrowUp')
await new Promise((r) => setTimeout(r, 200))
console.log('after ArrowUp', await read())

await page.screenshot({ path: 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\volume-desktop-after.png' })
await browser.close()
