import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage()
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
const durations = await p.evaluate(async () => {
  const out = []
  for (let i = 1; i <= 10; i++) {
    const src = `/audio/02/${String(i).padStart(2, '0')}.mp3`
    const a = new Audio()
    a.preload = 'metadata'
    const d = await new Promise((resolve) => {
      const done = (v) => resolve(v)
      a.addEventListener('loadedmetadata', () => done(a.duration), { once: true })
      a.addEventListener('error', () => done(-1), { once: true })
      setTimeout(() => done(-2), 8000)
      a.src = src
    })
    out.push({ src, duration: d })
  }
  return out
})
for (const x of durations) console.log(x.src, x.duration, Math.floor(x.duration / 60) + ':' + String(Math.floor(x.duration % 60)).padStart(2, '0'))
await b.close()
