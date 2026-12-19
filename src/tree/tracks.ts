// 站點專輯曲目：鍵是聖誕樹上的 0-based 專輯索引（17 張專輯順序）
// 17 張專輯全部接入：04 / 07 / 08 為未重製的 V5，其餘 14 張為 V7
// 歌名與專輯名均使用繁體中文
export type Track = {
  title: string
  src: string
  duration: number
}

export const ALBUM_TRACKS: Record<number, Track[]> = {
  // 01 Cyndi Begin
  0: [
    { title: "灰姑娘的眼淚", src: '/audio/01/01.mp3', duration: 279.294 },
    { title: "Beauty", src: '/audio/01/02.mp3', duration: 239.8 },
    { title: "當你", src: '/audio/01/03.mp3', duration: 203.201 },
    { title: "On My Way", src: '/audio/01/04.mp3', duration: 248.375 },
    { title: "我以為", src: '/audio/01/05.mp3', duration: 262.734 },
    { title: "Baby Baby Tell Me", src: '/audio/01/06.mp3', duration: 210.96 },
    { title: "非 Soul Mate", src: '/audio/01/07.mp3', duration: 243.373 },
    { title: "As Time Goes By", src: '/audio/01/08.mp3', duration: 270.961 },
    { title: "這……", src: '/audio/01/09.mp3', duration: 212.44 },
    { title: "幸福背後", src: '/audio/01/10.mp3', duration: 249.134 },
  ],
  // 02 愛你
  1: [
    { title: "愛你", src: '/audio/02/01.mp3', duration: 219.627 },
    { title: "月光", src: '/audio/02/02.mp3', duration: 245.706 },
    { title: "明天見", src: '/audio/02/03.mp3', duration: 257.96 },
    { title: "戀愛節奏", src: '/audio/02/04.mp3', duration: 269.708 },
    { title: "糖罐子", src: '/audio/02/05.mp3', duration: 277.493 },
    { title: "愛的套餐", src: '/audio/02/06.mp3', duration: 204.908 },
    { title: "第一次愛的人", src: '/audio/02/07.mp3', duration: 233.213 },
    { title: "抱著你哭", src: '/audio/02/08.mp3', duration: 284.547 },
    { title: "心心相印", src: '/audio/02/09.mp3', duration: 229.773 },
    { title: "羽毛", src: '/audio/02/10.mp3', duration: 235.481 },
  ],
  // 03 Honey
  2: [
    { title: "Honey", src: '/audio/03/01.mp3', duration: 214.388 },
    { title: "翹翹板", src: '/audio/03/02.mp3', duration: 219.134 },
    { title: "翅膀", src: '/audio/03/03.mp3', duration: 257.427 },
    { title: "木馬屠城記", src: '/audio/03/04.mp3', duration: 204.774 },
    { title: "飛吧", src: '/audio/03/05.mp3', duration: 254.934 },
    { title: "失戀歌迷黨", src: '/audio/03/06.mp3', duration: 221.068 },
    { title: "青春考卷", src: '/audio/03/07.mp3', duration: 304.534 },
    { title: "愛的滑翔翼", src: '/audio/03/08.mp3', duration: 296.828 },
    { title: "往幸福出發吧", src: '/audio/03/09.mp3', duration: 222.133 },
    { title: "愛情城堡", src: '/audio/03/10.mp3', duration: 206.814 },
  ],
  // 04 閃耀 2005（新歌+節奏精選）
  3: [
    { title: "DA DA DA", src: '/audio/04/01.mp3', duration: 230.373 },
    { title: "月光閃耀", src: '/audio/04/02.mp3', duration: 257.335 },
  ],
  // 05 Cyndi With U
  4: [
    { title: "睫毛彎彎", src: '/audio/05/01.mp3', duration: 244.933 },
    { title: "打起精神來", src: '/audio/05/02.mp3', duration: 251.627 },
    { title: "我會好好的", src: '/audio/05/03.mp3', duration: 270.533 },
    { title: "WooSa WooSa", src: '/audio/05/04.mp3', duration: 198.84 },
    { title: "手錶", src: '/audio/05/05.mp3', duration: 228.761 },
    { title: "想和你", src: '/audio/05/06.mp3', duration: 226.8 },
    { title: "You Are My Only Love", src: '/audio/05/07.mp3', duration: 236 },
    { title: "太陽萬歲", src: '/audio/05/08.mp3', duration: 224.134 },
    { title: "丟銅板", src: '/audio/05/09.mp3', duration: 243.773 },
    { title: "夢的光點", src: '/audio/05/10.mp3', duration: 231.601 },
  ],
  // 06 Magic Cyndi
  5: [
    { title: "愛的天靈靈", src: '/audio/06/01.mp3', duration: 232.228 },
    { title: "那年夏天寧靜的海", src: '/audio/06/02.mp3', duration: 252.133 },
    { title: "原來這才是真的你", src: '/audio/06/03.mp3', duration: 263.174 },
    { title: "火車快開", src: '/audio/06/04.mp3', duration: 204.934 },
    { title: "蝴蝶", src: '/audio/06/05.mp3', duration: 264.466 },
    { title: "我和你", src: '/audio/06/06.mp3', duration: 253.8 },
    { title: "愛上了就不得了", src: '/audio/06/07.mp3', duration: 208.934 },
    { title: "迷你電影", src: '/audio/06/08.mp3', duration: 248.934 },
    { title: "衣櫥的秘密", src: '/audio/06/09.mp3', duration: 225.161 },
    { title: "約定", src: '/audio/06/10.mp3', duration: 215.334 },
  ],
  // 07 Red Cyndi 2008新歌+精選
  6: [
    { title: "Hi Hi Bye Bye", src: '/audio/07/01.mp3', duration: 243.067 },
    { title: "水仙", src: '/audio/07/02.mp3', duration: 217.64 },
    { title: "因為是你", src: '/audio/07/03.mp3', duration: 263.493 },
  ],
  // 08 美麗的日子
  7: [
    { title: "美麗的日子", src: '/audio/08/01.mp3', duration: 225.388 },
    { title: "輕微", src: '/audio/08/02.mp3', duration: 264.067 },
    { title: "等", src: '/audio/08/03.mp3', duration: 231.294 },
    { title: "女生我最大", src: '/audio/08/04.mp3', duration: 198.4 },
    { title: "當愛情來了", src: '/audio/08/05.mp3', duration: 231.24 },
    { title: "我會好好的", src: '/audio/08/06.mp3', duration: 272.307 },
    { title: "睫毛彎彎", src: '/audio/08/07.mp3', duration: 247.134 },
    { title: "愛你（電音版）", src: '/audio/08/08.mp3', duration: 275.333 },
    { title: "幸福背後", src: '/audio/08/09.mp3', duration: 252.04 },
    { title: "月光（日本原曲編曲版）", src: '/audio/08/10.mp3', duration: 258.667 },
  ],
  // 09 心電心
  8: [
    { title: "Happy Loving", src: '/audio/09/01.mp3', duration: 195.094 },
    { title: "心電心", src: '/audio/09/02.mp3', duration: 227.041 },
    { title: "我很好，那麼你呢？", src: '/audio/09/03.mp3', duration: 233.068 },
    { title: "別說", src: '/audio/09/04.mp3', duration: 241.294 },
    { title: "我會更好", src: '/audio/09/05.mp3', duration: 261.44 },
    { title: "喜歡你怎麼辦", src: '/audio/09/06.mp3', duration: 262.494 },
    { title: "Shining", src: '/audio/09/07.mp3', duration: 201.773 },
    { title: "很愛", src: '/audio/09/08.mp3', duration: 271.16 },
    { title: "Mr. Honey", src: '/audio/09/09.mp3', duration: 201.04 },
    { title: "小星星", src: '/audio/09/10.mp3', duration: 326.494 },
  ],
  // 10 (黏黏)²
  9: [
    { title: "想你想你", src: '/audio/10/01.mp3', duration: 190.907 },
    { title: "愛太空", src: '/audio/10/02.mp3', duration: 274.987 },
    { title: "陪我到以後", src: '/audio/10/03.mp3', duration: 242.533 },
    { title: "黏黏黏黏", src: '/audio/10/04.mp3', duration: 200.747 },
    { title: "搖滾吧姑娘", src: '/audio/10/05.mp3', duration: 235.947 },
    { title: "不哭", src: '/audio/10/06.mp3', duration: 259.533 },
    { title: "自行浪漫", src: '/audio/10/07.mp3', duration: 241.867 },
    { title: "下一頁的我", src: '/audio/10/08.mp3', duration: 349.133 },
    { title: "一直幸福", src: '/audio/10/09.mp3', duration: 252.56 },
    { title: "愛的ATM", src: '/audio/10/10.mp3', duration: 215.307 },
  ],
  // 11 愛不愛
  10: [
    { title: "愛不愛 (Intro)", src: '/audio/11/01.mp3', duration: 39.867 },
    { title: "愛不愛", src: '/audio/11/02.mp3', duration: 216.067 },
    { title: "變成陌生人", src: '/audio/11/03.mp3', duration: 269.093 },
    { title: "上了你的癮", src: '/audio/11/04.mp3', duration: 280.173 },
    { title: "忘了我也不錯 (Intro)", src: '/audio/11/05.mp3', duration: 41.293 },
    { title: "忘了我也不錯", src: '/audio/11/06.mp3', duration: 269.04 },
    { title: "任性情人", src: '/audio/11/07.mp3', duration: 213.493 },
    { title: "愛情句型", src: '/audio/11/08.mp3', duration: 250.467 },
    { title: "匿名的安慰", src: '/audio/11/09.mp3', duration: 246.507 },
    { title: "你在哪裡？", src: '/audio/11/10.mp3', duration: 239.933 },
    { title: "絕配 (Intro)", src: '/audio/11/11.mp3', duration: 48.893 },
    { title: "絕配", src: '/audio/11/12.mp3', duration: 237.533 },
    { title: "立刻出發", src: '/audio/11/13.mp3', duration: 285.307 },
    { title: "立刻出發 (Outro)", src: '/audio/11/14.mp3', duration: 41.027 },
  ],
  // 12 第10個王心凌
  11: [
    { title: "天使的偏執", src: '/audio/12/01.mp3', duration: 262.014 },
    { title: "Baby Boy", src: '/audio/12/02.mp3', duration: 195.048 },
    { title: "愛呢", src: '/audio/12/03.mp3', duration: 250.95 },
    { title: "陳淑芬與林志豪", src: '/audio/12/04.mp3', duration: 229.042 },
    { title: "昨天、今天", src: '/audio/12/05.mp3', duration: 213.066 },
    { title: "說不出的味道", src: '/audio/12/06.mp3', duration: 253.005 },
    { title: "孤獨的嘉年華會", src: '/audio/12/07.mp3', duration: 264.057 },
    { title: "碰碰", src: '/audio/12/08.mp3', duration: 204.057 },
    { title: "兩人份的幸福", src: '/audio/12/09.mp3', duration: 255.048 },
    { title: "從未到過的地方", src: '/audio/12/10.mp3', duration: 233.035 },
  ],
  // 13 敢要敢不要
  12: [
    { title: "BFF", src: '/audio/13/01.mp3', duration: 208.051 },
    { title: "少女的祈禱", src: '/audio/13/02.mp3', duration: 215.017 },
    { title: "敢要敢不要", src: '/audio/13/03.mp3', duration: 248.082 },
    { title: "哭泣Baby", src: '/audio/13/04.mp3', duration: 235.079 },
    { title: "給我多一些", src: '/audio/13/05.mp3', duration: 216.95 },
    { title: "一點點", src: '/audio/13/06.mp3', duration: 227.091 },
    { title: "遠在眼前的你", src: '/audio/13/07.mp3', duration: 267.029 },
    { title: "我懂了", src: '/audio/13/08.mp3', duration: 274.088 },
    { title: "一個人的日子", src: '/audio/13/09.mp3', duration: 255.048 },
    { title: "去遠方", src: '/audio/13/10.mp3', duration: 214.088 },
  ],
  // 14 CYNDILOVES2SING 愛。心凌
  13: [
    { title: "在青春迷失的咖啡館", src: '/audio/14/01.mp3', duration: 218.097 },
    { title: "披著羊皮的狼", src: '/audio/14/02.mp3', duration: 201.527 },
    { title: "愛的重量", src: '/audio/14/03.mp3', duration: 214.474 },
    { title: "生命中的美好缺憾", src: '/audio/14/04.mp3', duration: 248.286 },
    { title: "教海鷗飛行的貓", src: '/audio/14/05.mp3', duration: 214.738 },
    { title: "劈你的雷正在路上", src: '/audio/14/06.mp3', duration: 221.072 },
    { title: "大眠", src: '/audio/14/07.mp3', duration: 239.555 },
    { title: "到處不存在的我", src: '/audio/14/08.mp3', duration: 261.219 },
    { title: "房客", src: '/audio/14/09.mp3', duration: 192.647 },
    { title: "沉睡的森林", src: '/audio/14/10.mp3', duration: 218.27 },
  ],
  // 15 My!Cyndi!
  14: [
    { title: "劈你的雷正在路上", src: '/audio/15/01.mp3', duration: 221 },
    { title: "彩虹的微笑", src: '/audio/15/02.mp3', duration: 172.5 },
    { title: "愛你 (My! Cyndi! 版)", src: '/audio/15/03.mp3', duration: 210.75 },
    { title: "花的嫁紗", src: '/audio/15/04.mp3', duration: 255.5 },
    { title: "還是好朋友", src: '/audio/15/05.mp3', duration: 219.25 },
    { title: "我會好好的", src: '/audio/15/06.mp3', duration: 270.054 },
    { title: "月光", src: '/audio/15/07.mp3', duration: 247.696 },
    { title: "睫毛彎彎 (My! Cyndi! 版)", src: '/audio/15/08.mp3', duration: 224.25 },
    { title: "組曲 (愛的天靈靈+水仙+飄飄)", src: '/audio/15/09.mp3', duration: 419.25 },
    { title: "羽毛", src: '/audio/15/10.mp3', duration: 166.25 },
    { title: "明天見", src: '/audio/15/11.mp3', duration: 161 },
    { title: "黃昏曉", src: '/audio/15/12.mp3', duration: 175.25 },
    { title: "隱形的翅膀", src: '/audio/15/13.mp3', duration: 141 },
    { title: "曖昧", src: '/audio/15/14.mp3', duration: 163 },
    { title: "大眠", src: '/audio/15/15.mp3', duration: 249.25 },
    { title: "那年夏天寧靜的海", src: '/audio/15/16.mp3', duration: 250.5 },
    { title: "這就是愛", src: '/audio/15/17.mp3', duration: 240.5 },
    { title: "第一次愛的人", src: '/audio/15/18.mp3', duration: 229.25 },
    { title: "Honey", src: '/audio/15/19.mp3', duration: 213 },
    { title: "當你", src: '/audio/15/20.mp3', duration: 263.75 },
    { title: "My! Cyndi!", src: '/audio/15/21.mp3', duration: 274.343 },
  ],
  // 16 BITE BACK
  15: [
    { title: "最想你的", src: '/audio/16/01.mp3', duration: 258.25 },
    { title: "BITE BACK", src: '/audio/16/02.mp3', duration: 210.8 },
    { title: "對賭", src: '/audio/16/03.mp3', duration: 260.439 },
    { title: "SUGAR HIGH", src: '/audio/16/04.mp3', duration: 159.2 },
    { title: "言不由衷", src: '/audio/16/05.mp3', duration: 299.561 },
    { title: "浮誇", src: '/audio/16/06.mp3', duration: 235.875 },
    { title: "一律建議分手吧", src: '/audio/16/07.mp3', duration: 175.875 },
    { title: "感情用事", src: '/audio/16/08.mp3', duration: 237.125 },
    { title: "人間遇見", src: '/audio/16/09.mp3', duration: 195.625 },
    { title: "忘了說，你已經很好了", src: '/audio/16/10.mp3', duration: 238.336 },
  ],
  // 17 Fly Cyndi
  16: [
    { title: "飄飄", src: '/audio/17/01.mp3', duration: 204.867 },
    { title: "熱愛", src: '/audio/17/02.mp3', duration: 215.493 },
    { title: "這就是愛", src: '/audio/17/03.mp3', duration: 239.6 },
    { title: "瞬間", src: '/audio/17/04.mp3', duration: 264.4 },
    { title: "雙人舞", src: '/audio/17/05.mp3', duration: 226.507 },
    { title: "日落前七分鐘", src: '/audio/17/06.mp3', duration: 235.827 },
    { title: "幸福神偷", src: '/audio/17/07.mp3', duration: 200.84 },
    { title: "還是好朋友", src: '/audio/17/08.mp3', duration: 224.228 },
    { title: "泡泡糖", src: '/audio/17/09.mp3', duration: 216.667 },
    { title: "睜開眼", src: '/audio/17/10.mp3', duration: 314.64 },
  ],}

export const ALBUM_TITLES: Record<number, string> = {
  0: "Cyndi Begin",
  1: "愛你",
  2: "Honey",
  3: "閃耀 2005（新歌+節奏精選）",
  4: "Cyndi With U",
  5: "Magic Cyndi",
  6: "Red Cyndi 2008新歌+精選",
  7: "美麗的日子",
  8: "心電心",
  9: "(黏黏)²",
  10: "愛不愛",
  11: "第10個王心凌",
  12: "敢要敢不要",
  13: "CYNDILOVES2SING 愛。心凌",
  14: "My!Cyndi!",
  15: "BITE BACK",
  16: "Fly Cyndi",
}

export function getAlbumTracks(albumIndex: number): Track[] | undefined {
  return ALBUM_TRACKS[albumIndex]
}

export function getAlbumTitle(albumIndex: number): string | undefined {
  return ALBUM_TITLES[albumIndex]
}

export function getPlayableAlbumIndices(): number[] {
  return Object.keys(ALBUM_TRACKS)
    .map(Number)
    .sort((a, b) => a - b)
}

export function getAlbumCover(albumIndex: number): string {
  return `/albums/${String(albumIndex + 1).padStart(2, '0')}.webp`
}

export function getAlbumTape(albumIndex: number): string {
  return `/albums/tape-${String(albumIndex + 1).padStart(2, '0')}.webp`
}
