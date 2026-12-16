import puppeteer from 'puppeteer-core'
const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })
const p = await b.newPage()
await p.setViewport({ width: 1440, height: 900 })
await p.setRequestInterception(true)
p.on('request', (req) => {
  if (req.url().match(/\.(mp4|webm|mov)(\?|$)/i)) req.abort()
  else req.continue()
})
await p.goto('https://feng-ph.github.io/warm-winter-christmas-tree/?skipIntro=1&clean=1', { waitUntil: 'domcontentloaded', timeout: 60000 })
await p.waitForSelector('canvas', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 15000))
await p.screenshot({ path: `${OUT}\\ref-site-novideo.png` })
console.log('done')
await b.close()
