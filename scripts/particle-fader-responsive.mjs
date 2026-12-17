import puppeteer from 'puppeteer-core'
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox','--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu','--autoplay-policy=no-user-gesture-required','--mute-audio'] })
const cases = [
  { name: 'mobile', w: 390, h: 844, mobile: true },
  { name: 'tablet', w: 1024, h: 768, mobile: false },
  { name: 'landscape-phone', w: 667, h: 375, mobile: true },
]
for (const c of cases) {
  const page = await browser.newPage()
  await page.setViewport({ width: c.w, height: c.h, isMobile: c.mobile, hasTouch: c.mobile, deviceScaleFactor: 1 })
  await page.goto('http://127.0.0.1:5173/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded' })
  await new Promise(r => setTimeout(r, 800))
  await page.evaluate(() => { const e = document.querySelector('.pages'); if (e) e.scrollTo({ top: e.clientHeight, behavior: 'instant' }) })
  await page.waitForSelector('.player-overlay.is-ready', { timeout: 60000 })
  await page.waitForSelector('.player-fader', { timeout: 60000 })
  await new Promise(r => setTimeout(r, 800))
  const info = await page.evaluate(() => {
    const rect = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right) } }
    return { vw: innerWidth, vh: innerHeight, keys: rect('.player-keys'), fader: rect('.player-fader'), row: rect('.player-button-row'), controls: rect('.player-controls'), progress: rect('.player-progress-wrap') }
  })
  console.log(c.name, JSON.stringify(info))
  await page.screenshot({ path: `C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\particle-fader-${c.name}.png` })
  await page.close()
}
await browser.close()
