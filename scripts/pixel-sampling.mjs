// 在页面内逐帧读取 WebGL 画面亮度，判断“黑闪”是否真的发生在渲染输出里
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 800 })
await page.goto('http://127.0.0.1:5173/?skipIntro=1&debugBuffer=1', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1200))
await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await page.waitForSelector('.winter-root canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 9000))

const result = await page.evaluate(
  () =>
    new Promise((resolve) => {
      const canvas = document.querySelector('.winter-root canvas')
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
      if (!gl) return resolve({ error: 'no gl' })
      const W = canvas.width
      const H = canvas.height
      const tile = 24
      const tiles = []
      for (let gy = 1; gy <= 4; gy++) {
        for (let gx = 1; gx <= 5; gx++) {
          tiles.push([Math.floor((W * gx) / 6), Math.floor((H * gy) / 5)])
        }
      }
      const buf = new Uint8Array(tile * tile * 4)
      const samples = []
      const start = performance.now()
      let count = 0
      const tick = () => {
        const t = performance.now() - start
        const prev = gl.getParameter(gl.FRAMEBUFFER_BINDING)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        let sum = 0
        let n = 0
        for (const [x, y] of tiles) {
          gl.readPixels(x, y, tile, tile, gl.RGBA, gl.UNSIGNED_BYTE, buf)
          for (let i = 0; i < buf.length; i += 4) {
            sum += 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2]
            n++
          }
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, prev)
        samples.push([Math.round(t), +(sum / n).toFixed(1)])
        count++
        if (t < 12000) requestAnimationFrame(tick)
        else resolve({ samples, frames: count, fps: +(count / 12).toFixed(1) })
      }
      requestAnimationFrame(tick)
    })
)
if (result.samples) {
  const vals = result.samples.map((s) => s[1])
  const sorted = [...vals].sort((a, b) => a - b)
  const med = sorted[Math.floor(sorted.length / 2)]
  const dark = result.samples.filter((s) => s[1] < med * 0.6)
  console.log('frames', result.frames, 'fps', result.fps, 'median', med)
  console.log('dark frames:', JSON.stringify(dark.slice(0, 10)), 'count', dark.length)
  console.log('min/max', Math.min(...vals), Math.max(...vals))
} else {
  console.log(JSON.stringify(result))
}
await browser.close()
