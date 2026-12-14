// 把 21 张专辑封面渲染成透明背景的磁带盒 PNG（给 3D 圣诞树当挂卡贴图）
import puppeteer from 'puppeteer-core'

const OUT = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\my-site\\public\\albums'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 600, height: 700, deviceScaleFactor: 2 })

for (let i = 1; i <= 21; i++) {
  const n = String(i).padStart(2, '0')
  await page.goto(`http://127.0.0.1:5173/_case.html?img=/albums/${n}.webp`, { waitUntil: 'networkidle0' })
  const el = await page.$('.frame')
  await el.screenshot({ path: `${OUT}\\case-${n}.png`, omitBackground: true })
  console.log('rendered', n)
}
await browser.close()
