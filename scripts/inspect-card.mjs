// 放大小样：截取圆环正中间那张照片，用来检查图片有没有被镜像、清晰度是否正常。
import puppeteer from 'puppeteer-core'

const TARGET = process.argv[2] || 'http://127.0.0.1:4174/'
const OUT = process.argv[3] || 'card-zoom.png'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 3 })
await page.goto(TARGET, { waitUntil: 'networkidle0', timeout: 60000 })
await page.waitForSelector('.photo img')
await new Promise((r) => setTimeout(r, 1200))

const handle = await page.evaluateHandle(() => {
  const cards = [...document.querySelectorAll('.photo')]
  return cards
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter((c) => c.r.width > 20 && c.r.height > 20)
    .sort((a, b) => {
      const da = Math.abs(a.r.left + a.r.width / 2 - window.innerWidth / 2)
      const db = Math.abs(b.r.left + b.r.width / 2 - window.innerWidth / 2)
      return da - db
    })[0].el
})

await handle.asElement().screenshot({ path: OUT })
await browser.close()
console.log('ok')
