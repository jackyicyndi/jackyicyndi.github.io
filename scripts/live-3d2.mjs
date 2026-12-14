import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage()
await p.setViewport({ width: 1440, height: 900 })
await p.goto('https://jackyicyndi.github.io/?skipIntro=1', { waitUntil: 'domcontentloaded', timeout: 60000 })
await new Promise((r) => setTimeout(r, 1500))
await p.evaluate(() => { const el = document.querySelector('.pages'); if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' }) })
await p.waitForSelector('.winter-root canvas', { timeout: 90000 })
await new Promise((r) => setTimeout(r, 30000))
await p.screenshot({ path: 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\live-3d-tree2.png' })
console.log('done')
await b.close()


