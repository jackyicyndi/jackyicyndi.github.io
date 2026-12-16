import puppeteer from 'puppeteer-core'
const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage()
await p.setViewport({ width: 1440, height: 900 })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
try {
  await p.goto('https://feng-ph.github.io/warm-winter-christmas-tree/?skipIntro=1&clean=1', { waitUntil: 'domcontentloaded', timeout: 60000 })
  await p.waitForSelector('canvas', { timeout: 60000 })
  await new Promise((r) => setTimeout(r, 25000))
  await p.screenshot({ path: `${OUT}\\ref-site.png` })
  console.log('ref shot done')
} catch (e) { console.log('FAIL', e.message) }
await b.close()
