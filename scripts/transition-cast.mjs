// 鎶撹浆鍦哄抚锛圕DP screencast锛?import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\trans-frames'
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto('http://127.0.0.1:5173/?skipIntro=1&openCard=0', { waitUntil: 'domcontentloaded' })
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

const client = await page.createCDPSession()
let frames = []
client.on('Page.screencastFrame', async (ev) => {
  frames.push(ev.data)
  await client.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {})
})
await client.send('Page.startScreencast', { format: 'jpeg', quality: 75, maxWidth: 1440, maxHeight: 900, everyNthFrame: 1 })
await new Promise((r) => setTimeout(r, 120))
await page.mouse.up()
await new Promise((r) => setTimeout(r, 2600))
await client.send('Page.stopScreencast')
console.log('frames:', frames.length)
const take = frames.slice(0, 130)
take.forEach((data, i) => fs.writeFileSync(`${OUT}\\f${String(i).padStart(3, '0')}.jpg`, Buffer.from(data, 'base64')))
await browser.close()

