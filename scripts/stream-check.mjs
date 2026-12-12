// 验证：滚动是否无缝循环、拖动是否生效
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1200, height: 800 })
await page.goto('http://127.0.0.1:4174/', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.strip')
await new Promise((r) => setTimeout(r, 500))

const readX = async () =>
  page.evaluate(() => {
    const el = document.querySelector('.strip')
    if (!el) return null
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
    return Math.round(m.m41 * 10) / 10
  })

const samples = []
for (let i = 0; i < 14; i++) {
  samples.push(await readX())
  await new Promise((r) => setTimeout(r, 250))
}
console.log('offset samples:', samples.join(', '))

const before = await readX()
await page.mouse.move(600, 450)
await page.mouse.down()
for (let i = 1; i <= 8; i++) {
  await page.mouse.move(600 + i * 25, 450)
  await new Promise((r) => setTimeout(r, 16))
}
await page.mouse.up()
await new Promise((r) => setTimeout(r, 300))
const after = await readX()
console.log(`drag: ${before} -> ${after} (delta ${Math.round(after - before)})`)

await browser.close()
