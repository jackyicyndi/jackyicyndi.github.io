// 重新生成 17 张专辑的盒面 / 内页 / 小磁带贴图（透明背景）
// 依赖 scripts/album-data.json（专辑顺序、标题、曲目）和 scripts/templates 下的模板
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const SITE = 'C:\\Users\\jacky\\Documents\\deepseek-harness\\default-workspace\\my-site'
const OUT = path.join(SITE, 'public', 'albums')
const TMP = path.join(SITE, 'public', '_render')
const ALBUMS = JSON.parse(fs.readFileSync(path.join(SITE, 'scripts', 'album-data.json'), 'utf8'))

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function buildLidbackHtml(album) {
  const n = album.tracks.length
  const cols = n <= 5 ? 1 : n <= 10 ? 2 : 3
  const perCol = Math.ceil(n / cols)
  const fontSize = n <= 10 ? 12 : n <= 14 ? 10 : 8.5
  const gap = n <= 10 ? 7 : n <= 14 ? 5 : 3.5
  const colGap = cols === 1 ? 0 : cols === 2 ? 18 : 8
  const numberWidth = n > 10 ? 12 : 16
  const numberSize = Math.max(7, fontSize * 0.75)

  let extra = `
    .tracks { gap: ${colGap}px; }
    .col { flex: 1 1 0; min-width: 0; gap: ${gap}px; }
    .tr { font-size: ${fontSize}px; gap: 4px; white-space: normal; line-height: 1.15; letter-spacing: 0; }
    .no { width: ${numberWidth}px; font-size: ${numberSize}px; }
    .album-name { max-width: 100%; overflow: hidden; }
  `

  const titleLen = [...album.title].length
  let titleSize = titleLen <= 6 ? 17 : titleLen <= 10 ? 15 : titleLen <= 16 ? 13 : 11
  const titleLs = titleLen <= 6 ? 0.26 : titleLen <= 10 ? 0.14 : titleLen <= 16 ? 0.08 : 0.04
  while (titleLen * titleSize * (1 + titleLs) > 280 && titleSize > 9) titleSize -= 0.5
  extra += `.album-name{font-size:${titleSize}px;letter-spacing:${titleLs}em;text-indent:${titleLs}em;}`

  let columns = ''
  for (let c = 0; c < cols; c++) {
    const start = c * perCol
    if (start >= n) break
    const end = Math.min(n, start + perCol)
    const items = album.tracks
      .slice(start, end)
      .map(
        (t, i) =>
          `<div class="tr"><span class="no">${String(start + i + 1).padStart(2, '0')}</span><span>${esc(t)}</span></div>`
      )
      .join('')
    columns += `<div class="col">${items}</div>`
  }

  const tpl = fs.readFileSync(path.join(SITE, 'scripts', 'templates', '_lidback.tpl.html'), 'utf8')
  return tpl
    .replace('__EXTRA_STYLE__', extra)
    .replaceAll('__TITLE__', esc(album.title))
    .replace('__INDEX__', album.index)
    .replace('__TRACKS__', columns)
}

// 先一次性准备好所有模板/生成的 HTML，避免渲染过程中 Vite 热更新
fs.rmSync(TMP, { recursive: true, force: true })
fs.mkdirSync(TMP, { recursive: true })
for (const name of ['_case.html', '_tray.html', '_tape.html']) {
  fs.copyFileSync(path.join(SITE, 'scripts', 'templates', name), path.join(TMP, name))
}
for (const album of ALBUMS) {
  fs.writeFileSync(path.join(TMP, `lidback-${album.index}.html`), buildLidbackHtml(album), 'utf8')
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

for (const album of ALBUMS) {
  const n = album.index
  // 盒面
  await page.goto(`http://127.0.0.1:5173/_render/_case.html?img=${n}`, {
    waitUntil: 'domcontentloaded',
  })
  await page.waitForSelector('.frame', { timeout: 60000 })
  await preload(`/albums/${n}.webp`)
  await new Promise((r) => setTimeout(r, 180))
  let el = await page.$('.frame')
  await el.screenshot({ path: path.join(OUT, `case-${n}.png`), omitBackground: true })

  // 盖子内页
  await page.goto(`http://127.0.0.1:5173/_render/lidback-${n}.html`, {
    waitUntil: 'domcontentloaded',
  })
  await page.waitForSelector('.frame', { timeout: 60000 })
  await preload(`/albums/${n}.webp`)
  await new Promise((r) => setTimeout(r, 180))
  el = await page.$('.frame')
  await el.screenshot({ path: path.join(OUT, `lidback-${n}.png`), omitBackground: true })

  // 小磁带
  await page.goto(`http://127.0.0.1:5173/_render/_tape.html?album=${n}`, {
    waitUntil: 'domcontentloaded',
  })
  await page.waitForSelector('.tape', { timeout: 60000 })
  await preload(`/albums/${n}.webp`)
  await new Promise((r) => setTimeout(r, 180))
  el = await page.$('.tape')
  await el.screenshot({ path: path.join(OUT, `tape-${n}.png`), omitBackground: true })
  console.log('rendered', n)
}

// 盒内托盘（共用）
await page.goto('http://127.0.0.1:5173/_render/_tray.html', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.frame', { timeout: 60000 })
await new Promise((r) => setTimeout(r, 250))
let el = await page.$('.frame')
await el.screenshot({ path: path.join(OUT, 'tray.png'), omitBackground: true })
console.log('tray done')

fs.rmSync(TMP, { recursive: true, force: true })
await browser.close()
