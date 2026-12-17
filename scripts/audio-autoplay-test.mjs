// 真实流程（含用户拖动松手手势）下自动播放检查，不强制允许自动播放
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'],
  defaultViewport: { width: 1440, height: 900 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await page.goto('http://127.0.0.1:5173/?skipIntro=1&openCard=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1000))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.tree-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 14000))
await page.mouse.move(720, 427)
await page.mouse.down()
await page.mouse.move(500, 440, { steps: 6 })
await page.mouse.move(220, 468, { steps: 8 })
await page.mouse.up()
await page.waitForSelector('.player-overlay.is-ready', { timeout: 9000 })
await new Promise((r) => setTimeout(r, 1500))
console.log(
  await page.evaluate(() => {
    const el = document.querySelector('.player-overlay')
    const a = document.querySelector('audio')
    return {
      dataPlaying: el?.getAttribute('data-playing'),
      paused: a?.paused,
      currentTime: a ? Number(a.currentTime.toFixed(2)) : null,
      src: a?.getAttribute('src'),
      activation: navigator.userActivation
        ? { isActive: navigator.userActivation.isActive, hasBeenActive: navigator.userActivation.hasBeenActive }
        : null,
    }
  })
)
await browser.close()
