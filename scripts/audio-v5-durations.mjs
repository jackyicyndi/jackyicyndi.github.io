import puppeteer from 'puppeteer-core'
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage()
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
const albums = ['01','05','10','14','16']
const result = await page.evaluate(async (albums) => {
  const out = {}
  for (const album of albums) {
    out[album] = []
    for (let i=1;i<=10;i++) {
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
}, albums)
for (const album of albums) {
  console.log('=== ' + album + ' ===')
  result[album].forEach((x,i)=>console.log(i+1, x.duration, x.src))
}
await browser.close()
