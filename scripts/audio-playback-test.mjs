// 真实音频播放测试（曲目切换、自动下一首、末首播完暂停）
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
page.on('console', (m) => {
  if (m.type() === 'error') console.log('[console.error]', m.text().slice(0, 200))
})
await page.goto('http://127.0.0.1:5173/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 900))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.player-overlay', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 2500))

const read = () =>
  page.evaluate(() => {
    const el = document.querySelector('.player-overlay')
    const a = document.querySelector('audio')
    return {
      track: el?.getAttribute('data-track'),
      playing: el?.getAttribute('data-playing'),
      times: [...document.querySelectorAll('.player-times span')].map((s) => s.textContent),
      current: a ? Number(a.currentTime.toFixed(2)) : null,
      duration: a ? Number((a.duration || 0).toFixed(2)) : null,
      paused: a?.paused,
      src: a?.getAttribute('src'),
    }
  })

console.log('start', await read())
await new Promise((r) => setTimeout(r, 1200))
console.log('after 1.2s', await read())
await page.click('button[aria-label="播放或暂停"]')
await new Promise((r) => setTimeout(r, 700))
console.log('paused', await read())
await page.click('button[aria-label="播放或暂停"]')
await new Promise((r) => setTimeout(r, 900))
console.log('resumed', await read())
await page.click('button[aria-label="快进 15 秒"]')
await new Promise((r) => setTimeout(r, 400))
console.log('+15s', await read())
await page.click('button[aria-label="下一首"]')
await new Promise((r) => setTimeout(r, 1600))
console.log('next', await read())
await page.click('button[aria-label="上一首"]')
await new Promise((r) => setTimeout(r, 1000))
console.log('prev', await read())

// 自动下一首
await page.evaluate(() => {
  const a = document.querySelector('audio')
  a.currentTime = Math.max(0, a.duration - 0.4)
})
await new Promise((r) => setTimeout(r, 2200))
console.log('auto-next', await read())

// 跳到最后一张，末首播完自动暂停
for (let i = 0; i < 8; i++) {
  await page.click('button[aria-label="下一首"]')
  await new Promise((r) => setTimeout(r, 250))
}
await new Promise((r) => setTimeout(r, 700))
console.log('last', await read())
await page.evaluate(() => {
  const a = document.querySelector('audio')
  a.currentTime = Math.max(0, a.duration - 0.4)
})
await new Promise((r) => setTimeout(r, 2200))
console.log('album-end', await read())
await browser.close()
