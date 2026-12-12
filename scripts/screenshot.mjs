// 开发辅助脚本：给本地预览截两张图，顺便检查手机端有没有横向溢出。
// 用法：node scripts/screenshot.mjs   （前提是 npm run dev 已经在跑）
import puppeteer from 'puppeteer-core'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = 'http://127.0.0.1:5173/'
const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--font-render-hinting=none'],
})

async function shoot(name, width, height, isMobile, fullPage) {
  const page = await browser.newPage()
  await page.setViewport({ width, height, isMobile, deviceScaleFactor: 2 })
  await page.goto(URL, { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts?.ready)
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }))
  await page.screenshot({ path: `${OUT}\\${name}.png`, fullPage })
  await page.close()
  const overflow = metrics.scrollWidth > metrics.innerWidth + 1
  console.log(
    `${name}: viewport=${metrics.innerWidth} scrollWidth=${metrics.scrollWidth} ` +
      `height=${metrics.scrollHeight} overflow=${overflow ? 'YES' : 'no'}`,
  )
  return overflow
}

const deskOverflow = await shoot('preview-home', 1440, 1700, false, false)
const mobileOverflow = await shoot('preview-mobile', 390, 844, true, false)
await browser.close()

if (deskOverflow || mobileOverflow) {
  console.error('检测到横向溢出，需要修 CSS')
  process.exit(1)
}
