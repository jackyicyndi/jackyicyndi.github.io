// 验证开盒后 Ctrl+滚轮（触控板捏合）缩放专辑，同时页面不缩放/不滚动
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
  defaultViewport: { width: 1440, height: 900 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await page.goto('http://127.0.0.1:5173/?skipIntro=1&openCard=14', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1000))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.tree-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 13000))

await page.evaluate(() => {
  window.__wheelEvents = 0
  window.__wheelPrevented = 0
  window.addEventListener(
    'wheel',
    (e) => {
      window.__wheelEvents++
      if (e.defaultPrevented) window.__wheelPrevented++
    },
    { passive: true, capture: true }
  )
})

const readState = () =>
  page.evaluate(() => {
    const pages = document.querySelector('.pages')
    return {
      scale: window.visualViewport ? window.visualViewport.scale : null,
      dpr: window.devicePixelRatio,
      pageScrollTop: pages ? pages.scrollTop : null,
      windowScrollY: window.scrollY,
      zoom: window.visualViewport ? window.visualViewport.width : null,
    }
  })

const before = await readState()
await page.screenshot({ path: 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\pinch-before.png' })

await page.mouse.move(720, 450)
await page.keyboard.down('Control')
for (let i = 0; i < 3; i++) {
  await page.mouse.wheel({ deltaY: -100 })
  await new Promise((r) => setTimeout(r, 140))
}
await page.keyboard.up('Control')
await new Promise((r) => setTimeout(r, 700))

const after = await readState()
await page.screenshot({ path: 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\pinch-after.png' })
const wheel = await page.evaluate(() => ({
  events: window.__wheelEvents,
  prevented: window.__wheelPrevented,
}))
console.log(JSON.stringify({ before, after, wheel }, null, 2))
await browser.close()
