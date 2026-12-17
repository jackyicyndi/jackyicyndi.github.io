// 仅重新渲染 17 张小磁带贴图（使用每张专辑的人脸优先底图 tapeart-NN.webp）
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const SITE = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\my-site'
const OUT = path.join(SITE, 'public', 'albums')
const TMP = path.join(SITE, 'public', '_render')
const ALBUMS = JSON.parse(fs.readFileSync(path.join(SITE, 'scripts', 'album-data.json'), 'utf8'))

fs.rmSync(TMP, { recursive: true, force: true })
fs.mkdirSync(TMP, { recursive: true })
fs.copyFileSync(path.join(SITE, 'scripts', 'templates', '_tape.html'), path.join(TMP, '_tape.html'))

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

for (const album of ALBUMS) {
  const n = album.index
  await page.goto(`http://127.0.0.1:5173/_render/_tape.html?album=${n}`, {
    waitUntil: 'domcontentloaded',
  })
  await page.waitForSelector('.tape', { timeout: 60000 })
  await preload(`/albums/tapeart-${n}.webp`)
  await new Promise((r) => setTimeout(r, 180))
  const el = await page.$('.tape')
  await el.screenshot({ path: path.join(OUT, `tape-${n}.png`), omitBackground: true })
  console.log('tape rendered', n)
}
await browser.close()
fs.rmSync(TMP, { recursive: true, force: true })
