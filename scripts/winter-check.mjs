// 3D 圣诞树检查：加载、渲染、截图
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const WAIT = Number(process.argv[2] || 12000)
const QUERY = process.argv[3] || ''

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message))
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}]`, m.text().slice(0, 200))
})
await page.setViewport({ width: 1440, height: 900 })
await page.goto('http://127.0.0.1:5173/' + QUERY, { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1000))

await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})

const t0 = Date.now()
await page.waitForSelector('.winter-root canvas', { timeout: 60000 }).catch((e) => console.log('canvas wait failed:', e.message))
console.log('canvas ready in', Date.now() - t0, 'ms')

await new Promise((r) => setTimeout(r, WAIT))
await page.screenshot({ path: `${OUT}\\winter-tree.png` })

const info = await page.evaluate(() => {
  const c = document.querySelector('.winter-root canvas')
  const r = c?.getBoundingClientRect()
  const gl = c?.getContext('webgl2') || c?.getContext('webgl')
  return {
    canvas: r ? `${Math.round(r.width)}x${Math.round(r.height)}` : null,
    hasGL: !!gl,
    renderer: gl ? gl.getParameter(gl.RENDERER) : null,
  }
})
console.log(JSON.stringify(info))
await browser.close()
