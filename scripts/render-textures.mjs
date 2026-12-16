// 重新生成树上的专辑壳 / 打开的盒内贴图（透明背景）
// 模板在 scripts/templates/，渲染时一次性复制到 public/_render，结束后删除
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const SITE = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\my-site'
const OUT = path.join(SITE, 'public', 'albums')
const TMP = path.join(SITE, 'public', '_render')

// 先把所有模板复制好，避免渲染过程中 Vite 因文件变动触发热更新/刷新
fs.rmSync(TMP, { recursive: true, force: true })
fs.mkdirSync(TMP, { recursive: true })
for (const name of ['_case.html', '_tray.html', '_lidback.html', '_tape.html']) {
  fs.copyFileSync(path.join(SITE, 'scripts', 'templates', name), path.join(TMP, name))
}

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 700, height: 760, deviceScaleFactor: 2 })

const preload = (url) =>
  page.evaluate(
    (src) =>
      new Promise((resolve) => {
        const img = new Image()
        img.onload = () => resolve(true)
        img.onerror = () => resolve(false)
        img.src = src
      }),
    url
  )

// 21 张专辑壳
for (let i = 1; i <= 21; i++) {
  const n = String(i).padStart(2, '0')
  await page.goto(`http://127.0.0.1:5173/_render/_case.html?img=${n}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.frame', { timeout: 60000 })
  await preload(`/albums/${n}.webp`)
  await new Promise((r) => setTimeout(r, 200))
  const el = await page.$('.frame')
  await el.screenshot({ path: path.join(OUT, `case-${n}.png`), omitBackground: true })
}
console.log('cases done')

// 盒内托盘
await page.goto('http://127.0.0.1:5173/_render/_tray.html', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.frame', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 300))
let el = await page.$('.frame')
await el.screenshot({ path: path.join(OUT, 'tray.png'), omitBackground: true })
console.log('tray done')

// 盖子内页（专辑照片 + 曲目表）
await page.goto('http://127.0.0.1:5173/_render/_lidback.html?album=02', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.frame', { timeout: 60000 })
await preload('/albums/02.webp')
await new Promise((r) => setTimeout(r, 300))
el = await page.$('.frame')
await el.screenshot({ path: path.join(OUT, 'lidback-02.png'), omitBackground: true })
console.log('lidback done')

// 小磁带（整壳照片版）
await page.goto('http://127.0.0.1:5173/_render/_tape.html?album=02', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.tape', { timeout: 60000 })
await preload('/albums/02.webp')
await new Promise((r) => setTimeout(r, 300))
el = await page.$('.tape')
await el.screenshot({ path: path.join(OUT, 'tape-02.png'), omitBackground: true })
console.log('tape done')

fs.rmSync(TMP, { recursive: true, force: true })
await browser.close()
