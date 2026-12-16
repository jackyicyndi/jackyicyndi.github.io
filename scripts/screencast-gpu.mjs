// 真实 GPU 下抓帧 + 帧率，检查树上光点爆闪
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\tree-frames'
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 800 })
await page.goto('http://127.0.0.1:5173/?skipIntro=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1200))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.winter-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 10000))

const fps = await page.evaluate(
  () =>
    new Promise((resolve) => {
      let n = 0
      const t0 = performance.now()
      const loop = () => {
        n++
        if (performance.now() - t0 < 3000) requestAnimationFrame(loop)
        else resolve(Math.round((n * 1000) / (performance.now() - t0)))
      }
      requestAnimationFrame(loop)
    })
)
console.log('rAF fps (page):', fps)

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
await page.screenshot({ path: `${OUT}\\..\\tree-gpu.png` })
await browser.close()
