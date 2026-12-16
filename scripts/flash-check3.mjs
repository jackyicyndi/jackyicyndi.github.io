import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\flash-frames2'
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 800 })
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
await new Promise((r) => setTimeout(r, 1200))
await p.evaluate(() => { const el = document.querySelector('.pages'); if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' }) })
await p.waitForSelector('.winter-root canvas', { timeout: 60000 })
for (let i = 0; i < 50; i++) {
  await p.screenshot({ path: `${OUT}\\f${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 60 })
  await new Promise((r) => setTimeout(r, 140))
}
console.log('done')
await b.close()
