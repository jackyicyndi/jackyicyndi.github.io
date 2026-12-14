// 手机端检查：翻页 + 圣诞树布局
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 })
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.tapeCase')
await new Promise((r) => setTimeout(r, 1200))
await page.screenshot({ path: `${OUT}\\tree-mobile-1.png` })

await page.evaluate(() => {
  const el = document.querySelector('.pages')
  if (el) el.scrollTo({ top: el.clientHeight, behavior: 'instant' })
})
await new Promise((r) => setTimeout(r, 1500))
await page.screenshot({ path: `${OUT}\\tree-mobile-2.png` })

const info = await page.evaluate(() => {
  const cases = [...document.querySelectorAll('.tapeCase')]
  const r = cases[0]?.getBoundingClientRect()
  return { n: cases.length, firstW: r ? Math.round(r.width) : 0, h: window.innerHeight }
})
console.log(JSON.stringify(info))
await browser.close()
