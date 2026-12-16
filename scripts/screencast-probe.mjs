// 抓帧时同时探测 IntersectionObserver / 可见性 / WebGL 事件
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const URL = process.argv[2] || 'http://127.0.0.1:4173/?skipIntro=1'
const OUT = process.argv[3] || 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\tree-frames-probe'
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 800 })
const logs = []
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text().slice(0, 160)}`))
page.on('pageerror', (e) => logs.push(`PAGEERROR ${e.message}`))
await page.goto(URL, { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1200))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.winter-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 10000))

await page.evaluate(() => {
  window.__probe = { io: 0, vis: 0, lost: 0, restored: 0, raf: 0, frames: [] }
  const io = new IntersectionObserver(
    (es) => {
      window.__probe.io++
      window.__probe.lastRatio = es[0]?.intersectionRatio
    },
    { threshold: 0.12 }
  )
  io.observe(document.querySelector('.page-tree'))
  document.addEventListener('visibilitychange', () => window.__probe.vis++)
  const canvas = document.querySelector('.winter-root canvas')
  canvas.addEventListener('webglcontextlost', () => window.__probe.lost++)
  canvas.addEventListener('webglcontextrestored', () => window.__probe.restored++)
  const tick = () => {
    window.__probe.raf++
    window.__probe.frames.push(performance.now())
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})

const client = await page.createCDPSession()
const frames = []
client.on('Page.screencastFrame', async (ev) => {
  frames.push({ ts: ev.metadata.timestamp, data: ev.data })
  await client.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {})
})
await client.send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: 1280, maxHeight: 800, everyNthFrame: 1 })
await new Promise((r) => setTimeout(r, 12000))
await client.send('Page.stopScreencast')
const probe = await page.evaluate(() => {
  const p = window.__probe
  return { io: p.io, lastRatio: p.lastRatio, vis: p.vis, lost: p.lost, restored: p.restored, rafCount: p.raf, firstRaf: p.frames[0], lastRaf: p.frames[p.frames.length - 1] }
})
console.log('probe:', JSON.stringify(probe))
console.log('frames:', frames.length)
console.log('logs:', logs.slice(0, 10))
frames.forEach((f, i) => fs.writeFileSync(`${OUT}\\f${String(i).padStart(4, '0')}.jpg`, Buffer.from(f.data, 'base64')))
fs.writeFileSync(`${OUT}\\times.json`, JSON.stringify(frames.map((f) => f.ts)))
await browser.close()
