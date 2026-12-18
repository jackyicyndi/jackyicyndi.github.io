// 验证五张 V5 专辑的磁带拖放、播放、切歌；以及《爱你》音频删除后不再进播放器
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'],
  defaultViewport: { width: 1440, height: 900 },
})

const playable = [
  { album: 0, src: '/audio/01/01.mp3' },
  { album: 4, src: '/audio/05/01.mp3' },
  { album: 9, src: '/audio/10/01.mp3' },
  { album: 13, src: '/audio/14/01.mp3' },
  { album: 15, src: '/audio/16/01.mp3' },
]

for (const item of playable) {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
  await page.goto(`http://127.0.0.1:5173/?skipIntro=1&openCard=${item.album}`, { waitUntil: 'domcontentloaded' })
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
  let ok = true
  try {
    await page.waitForSelector('.player-overlay.is-ready', { timeout: 9000 })
  } catch {
    ok = false
  }
  await new Promise((r) => setTimeout(r, 1400))
  const info = await page.evaluate(() => {
    const a = document.querySelector('audio')
    const o = document.querySelector('.player-overlay')
    return {
      overlay: !!o,
      track: o?.getAttribute('data-track'),
      playing: o?.getAttribute('data-playing'),
      src: a?.getAttribute('src'),
      paused: a?.paused,
      current: a ? Number(a.currentTime.toFixed(2)) : null,
    }
  })
  const pass = ok && info.overlay && info.src === item.src && info.paused === false
  console.log(`album ${item.album}: ${pass ? 'PASS' : 'FAIL'} src=${item.src}`, JSON.stringify(info))
  await page.close()
}

// 未接音频的《爱你》不应进入播放器
{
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
  await new Promise((r) => setTimeout(r, 3500))
  console.log('album 02 (no audio) overlay count:', (await page.$$('.player-overlay')).length)
  await page.close()
}

await browser.close()
