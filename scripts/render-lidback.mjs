// 渲染盖子内侧的纸页贴图
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const SITE = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\my-site'
const OUT = `${SITE}\\public\\albums`
const TMP = `${SITE}\\public\\_render`
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 700, height: 760, deviceScaleFactor: 2 })
fs.mkdirSync(TMP, { recursive: true })
fs.copyFileSync(`${SITE}\\scripts\\templates\\_lidback.html`, `${TMP}\\_lidback.html`)
await page.goto('http://127.0.0.1:5173/_render/_lidback.html?album=02', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.frame')
await new Promise((r) => setTimeout(r, 500))
const el = await page.$('.frame')
await el.screenshot({ path: `${OUT}\\lidback-02.png`, omitBackground: true })
console.log('lidback done')
fs.rmSync(TMP, { recursive: true, force: true })
await browser.close()
