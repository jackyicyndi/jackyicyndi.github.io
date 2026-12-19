import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const audioRoot = path.resolve(scriptDir, '../public/audio')
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage()
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
const albums = fs.readdirSync(audioRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && /^\d{2}$/.test(entry.name))
  .map((entry) => entry.name)
  .sort()
const counts = Object.fromEntries(albums.map((album) => [
  album,
  fs.readdirSync(path.join(audioRoot, album)).filter((name) => /^\d{2}\.mp3$/.test(name)).length,
]))
const result = await page.evaluate(async ({ albums, counts }) => {
  const out = {}
  for (const album of albums) {
    out[album] = []
    for (let i=1;i<=counts[album];i++) {
      const src = `/audio/${album}/${String(i).padStart(2,'0')}.mp3`
      const a = new Audio()
      a.preload = 'metadata'
      const duration = await new Promise((resolve) => {
        const done = (v) => resolve(v)
        a.addEventListener('loadedmetadata', () => done(a.duration), { once: true })
        a.addEventListener('error', () => done(-1), { once: true })
        setTimeout(() => done(-2), 15000)
        a.src = src
      })
      out[album].push({ src, duration: Number(duration.toFixed(3)) })
    }
  }
  return out
}, { albums, counts })
fs.writeFileSync(path.join(scriptDir, 'audio-durations.json'), JSON.stringify(result, null, 2))
let total = 0, missing = 0
for (const album of albums) {
  for (const x of result[album]) { total++; if (x.duration <= 0) { missing++; console.log('BAD', x.src, x.duration) } }
}
console.log('albums', albums.length, 'tracks', total, 'bad', missing)
await browser.close()
