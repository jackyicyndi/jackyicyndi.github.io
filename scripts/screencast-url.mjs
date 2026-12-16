// 真实 GPU 下抓帧（可指定 URL / 输出目录）
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const URL = process.argv[2] || 'http://127.0.0.1:4173/?skipIntro=1'
const OUT = process.argv[3] || 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\tree-frames2'
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 800 })
await page.goto(URL, { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1200))
const isOurs = await page.evaluate(() => !!document.querySelector('.pages'))
if (isOurs) {
  await page.evaluate(() => {
    const el = document.querySelector('.pages')
    if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
  })
}
await page.waitForSelector('canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 10000))

const client = await page.createCDPSession()
const frames = []
client.on('Page.screencastFrame', async (ev) => {
  frames.push({ ts: ev.metadata.timestamp, data: ev.data })
  await client.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {})
})
await client.send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: 1280, maxHeight: 800, everyNthFrame: 1 })
await new Promise((r) => setTimeout(r, 10000))
await client.send('Page.stopScreencast')
console.log('frames captured:', frames.length)
frames.forEach((f, i) => fs.writeFileSync(`${OUT}\\f${String(i).padStart(4, '0')}.jpg`, Buffer.from(f.data, 'base64')))
fs.writeFileSync(`${OUT}\\times.json`, JSON.stringify(frames.map((f) => f.ts)))
await browser.close()
