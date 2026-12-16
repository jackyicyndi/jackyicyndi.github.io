// 渲染“打开的磁带盒托盘”和“小磁带”贴图（透明背景）
// 模板在 scripts/templates/，渲染时临时复制到 public，结束后删除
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
const copyTpl = (name) => {
  const dst = `${TMP}\\${name}`
  fs.copyFileSync(`${SITE}\\scripts\\templates\\${name}`, dst)
  return `_render/${name}`
}

const trayHref = copyTpl('_tray.html')
await page.goto(`http://127.0.0.1:5173/${trayHref}`, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.frame')
await new Promise((r) => setTimeout(r, 400))
let el = await page.$('.frame')
await el.screenshot({ path: `${OUT}\\tray.png`, omitBackground: true })
console.log('tray done')

const tapeHref = copyTpl('_tape.html')
for (const n of ['02']) {
  await page.goto(`http://127.0.0.1:5173/${tapeHref}?album=${n}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.tape')
  await new Promise((r) => setTimeout(r, 400))
  el = await page.$('.tape')
  await el.screenshot({ path: `${OUT}\\tape-${n}.png`, omitBackground: true })
  console.log('tape', n, 'done')
}

fs.rmSync(TMP, { recursive: true, force: true })
await browser.close()
