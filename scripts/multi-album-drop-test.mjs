// 验证 17 张专辑的磁带都能拖进播放器并播放对应第一首
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'],
  defaultViewport: { width: 1440, height: 900 },
})

let failures = 0
for (let album = 0; album < 17; album++) {
  const albumNo = String(album + 1).padStart(2, '0')
  const expected = `/audio/${albumNo}/01.mp3`
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
  await page.goto(`http://127.0.0.1:5173/?skipIntro=1&openCard=${album}`, { waitUntil: 'domcontentloaded' })
  await new Promise((r) => setTimeout(r, 1000))
  await page.evaluate(() => {
    const el = document.querySelector('.pages')
    if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
  })
  await page.waitForSelector('.tree-root canvas', { timeout: 60000 })
  await new Promise((r) => setTimeout(r, 8000))
  await page.mouse.move(720, 427)
  await page.mouse.down()
  await page.mouse.move(500, 440, { steps: 6 })
  await page.mouse.move(220, 468, { steps: 8 })
  await page.mouse.up()
  let ok = true
  try {
    await page.waitForSelector('.player-overlay.is-ready', { timeout: 9000 })
  } catch {
    ok = false
  }
  await new Promise((r) => setTimeout(r, 1200))
  const info = await page.evaluate(() => {
    const a = document.querySelector('audio')
    const o = document.querySelector('.player-overlay')
    return {
      overlay: !!o,
      src: a?.getAttribute('src'),
      paused: a?.paused,
      current: a ? Number(a.currentTime.toFixed(2)) : null,
    }
  })
  const pass = ok && info.overlay && info.src === expected && info.paused === false
  if (!pass) failures++
  console.log(`album ${albumNo}: ${pass ? 'PASS' : 'FAIL'} expected=${expected}`, JSON.stringify(info))
  await page.close()
}
console.log('FAILURES', failures)
await browser.close()
