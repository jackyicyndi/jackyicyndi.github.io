// 线上音频加载诊断（直接打开播放器，允许自动播放）
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
  defaultViewport: { width: 1440, height: 900 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await page.goto('https://jackyicyndi.github.io/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded', timeout: 90000 })
await new Promise((r) => setTimeout(r, 1500))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.player-overlay', { timeout: 90000 })
for (let i = 0; i < 14; i++) {
  await new Promise((r) => setTimeout(r, 1000))
  const st = await page.evaluate(() => {
    const a = document.querySelector('audio')
    return {
      current: a ? Number(a.currentTime.toFixed(2)) : null,
      ready: a?.readyState,
      network: a?.networkState,
      paused: a?.paused,
      duration: a ? Number((a.duration || 0).toFixed(2)) : null,
      error: a?.error ? a.error.code : null,
    }
  })
  console.log(i + 1, JSON.stringify(st))
}
await browser.close()
