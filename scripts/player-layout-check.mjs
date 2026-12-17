import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox','--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu','--autoplay-policy=no-user-gesture-required','--mute-audio'], defaultViewport: { width: 1440, height: 900 } })
const p = await b.newPage()
await p.goto('http://127.0.0.1:5173/?skipIntro=1&player=1', { waitUntil: 'domcontentloaded' })
await new Promise(r=>setTimeout(r,1000))
await p.evaluate(()=>{const e=document.querySelector('.pages'); if(e) e.scrollTo({top:e.clientHeight,behavior:'instant'})})
await p.waitForSelector('.player-overlay.is-ready',{timeout:60000})
await new Promise(r=>setTimeout(r,800))
console.log(await p.evaluate(()=>{
  const rect = s => { const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height), cy:Math.round(r.y+r.height/2)} }
  return {overlay: rect('.player-overlay'), deck: rect('.player-deck'), stage: rect('.player-stage'), volume: rect('.player-volume'), fader: rect('.vol-fader'), controls: rect('.player-controls'), back: rect('.player-back')}
}))
await b.close()
