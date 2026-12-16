// 视口适配检查：播放器页在 1280x720 和手机 390x844
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})

async function shot(width, height, name) {
  const page = await browser.newPage()
  await page.setViewport({ width, height })
  await page.goto('http://127.0.0.1:5173/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded' })
  await new Promise((r) => setTimeout(r, 900))
  await page.evaluate(() => {
    const el = document.querySelector('.pages')
    if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
  })
  await page.waitForSelector('.player-overlay', { timeout: 60000 })
  await new Promise((r) => setTimeout(r, 3500))
  await page.screenshot({ path: `${OUT}\\${name}.png` })
  await page.close()
}

await shot(1280, 720, 'player-1280')
await shot(390, 844, 'player-mobile')
await browser.close()
console.log('viewport shots done')
