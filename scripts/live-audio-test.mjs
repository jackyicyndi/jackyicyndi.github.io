// 线上验证：爱你这张专辑的真实音频在完整拖动流程下自动播放
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'],
  defaultViewport: { width: 1440, height: 900 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await page.goto('https://jackyicyndi.github.io/?skipIntro=1&openCard=1', { waitUntil: 'domcontentloaded', timeout: 90000 })
await new Promise((r) => setTimeout(r, 1500))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.tree-root canvas', { timeout: 90000 })
await new Promise((r) => setTimeout(r, 16000))
await page.mouse.move(720, 427)
await page.mouse.down()
await page.mouse.move(500, 440, { steps: 6 })
await page.mouse.move(220, 468, { steps: 8 })
await page.mouse.up()
await page.waitForSelector('.player-overlay.is-ready', { timeout: 30000 })
await new Promise((r) => setTimeout(r, 2000))
console.log(
  JSON.stringify(
    await page.evaluate(() => {
      const el = document.querySelector('.player-overlay')
      const a = document.querySelector('audio')
      return {
        dataPlaying: el?.getAttribute('data-playing'),
        dataTrack: el?.getAttribute('data-track'),
        paused: a?.paused,
        currentTime: a ? Number(a.currentTime.toFixed(2)) : null,
        src: a?.getAttribute('src'),
        times: [...document.querySelectorAll('.player-times span')].map((s) => s.textContent),
      }
    })
  )
)
await page.screenshot({ path: `${OUT}\\live-audio-player.png` })
await browser.close()
