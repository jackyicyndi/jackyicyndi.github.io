// 曲目切换 / 自动下一首 / 整张播完自动暂停 测试
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
  defaultViewport: { width: 1440, height: 900 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await page.goto('http://127.0.0.1:5173/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 900))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.player-overlay', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 1500))

const read = () =>
  page.evaluate(() => {
    const el = document.querySelector('.player-overlay')
    return {
      track: el?.getAttribute('data-track'),
      playing: el?.getAttribute('data-playing'),
      times: [...document.querySelectorAll('.player-times span')].map((s) => s.textContent),
    }
  })
const seekTo = async (value) => {
  await page.evaluate((v) => {
    const input = document.querySelector('.player-progress')
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(input, String(v))
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
}

console.log('start', await read())
await page.click('button[aria-label="下一首"]')
await new Promise((r) => setTimeout(r, 300))
console.log('next ->', await read())
await page.click('button[aria-label="上一首"]')
await new Promise((r) => setTimeout(r, 300))
console.log('prev ->', await read())

// 第一首快结束时：应自动进入下一首
await seekTo(217)
await new Promise((r) => setTimeout(r, 3000))
console.log('auto next ->', await read())

// 跳到最后一首，快结束时：应停在末尾并暂停
for (let i = 0; i < 8; i++) await page.click('button[aria-label="下一首"]')
await new Promise((r) => setTimeout(r, 300))
console.log('last track ->', await read())
await seekTo(233)
await new Promise((r) => setTimeout(r, 3000))
const end1 = await read()
await new Promise((r) => setTimeout(r, 1000))
const end2 = await read()
console.log('end ->', end1, 'then', end2)
await browser.close()
