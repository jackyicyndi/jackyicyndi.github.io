import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage()
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
const albums = ['01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16','17']
const counts = {'01':10,'02':10,'03':10,'04':2,'05':10,'06':10,'07':3,'08':10,'09':10,'10':10,'11':14,'12':10,'13':10,'14':10,'15':21,'16':10,'17':10}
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
fs.writeFileSync('C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\my-site\\scripts\\audio-durations.json', JSON.stringify(result, null, 2))
let total = 0, missing = 0
for (const album of albums) {
  for (const x of result[album]) { total++; if (x.duration <= 0) { missing++; console.log('BAD', x.src, x.duration) } }
}
console.log('albums', albums.length, 'tracks', total, 'bad', missing)
await browser.close()
