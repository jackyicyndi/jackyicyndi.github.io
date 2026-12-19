// 站点专辑曲目：键是圣诞树上的 0-based 专辑索引（17 张专辑顺序）
// 当前只接入用户指定的前五张 V7 音频：01 / 05 / 10 / 14 / 16
export type Track = {
  title: string
  src: string
  duration: number
}

export const ALBUM_TRACKS: Record<number, Track[]> = {
  // 01 Cyndi Begin
  0: [
    { title: "灰姑娘的眼泪", src: '/audio/01/01.mp3', duration: 279.294 },
    { title: "Beauty", src: '/audio/01/02.mp3', duration: 239.8 },
    { title: "当你", src: '/audio/01/03.mp3', duration: 203.201 },
    { title: "On My Way", src: '/audio/01/04.mp3', duration: 248.375 },
    { title: "我以为", src: '/audio/01/05.mp3', duration: 262.734 },
    { title: "Baby Baby Tell Me", src: '/audio/01/06.mp3', duration: 210.96 },
    { title: "非 Soul Mate", src: '/audio/01/07.mp3', duration: 243.373 },
    { title: "As Time Goes By", src: '/audio/01/08.mp3', duration: 270.961 },
    { title: "这……", src: '/audio/01/09.mp3', duration: 212.44 },
    { title: "幸福背后", src: '/audio/01/10.mp3', duration: 249.134 },
  ],
  // 05 Cyndi With U
  4: [
    { title: "睫毛弯弯", src: '/audio/05/01.mp3', duration: 244.933 },
    { title: "打起精神来", src: '/audio/05/02.mp3', duration: 251.627 },
    { title: "我会好好的", src: '/audio/05/03.mp3', duration: 270.533 },
    { title: "WooSa WooSa", src: '/audio/05/04.mp3', duration: 198.84 },
    { title: "手表", src: '/audio/05/05.mp3', duration: 228.761 },
    { title: "想和你", src: '/audio/05/06.mp3', duration: 226.8 },
    { title: "You Are My Only Love", src: '/audio/05/07.mp3', duration: 236 },
    { title: "太阳万岁", src: '/audio/05/08.mp3', duration: 224.134 },
    { title: "丢铜板", src: '/audio/05/09.mp3', duration: 243.773 },
    { title: "梦的光点", src: '/audio/05/10.mp3', duration: 231.601 },
  ],
  // 10 (黏黏)²
  9: [
    { title: "想你想你", src: '/audio/10/01.mp3', duration: 190.907 },
    { title: "爱太空", src: '/audio/10/02.mp3', duration: 274.987 },
    { title: "陪我到以后", src: '/audio/10/03.mp3', duration: 242.533 },
    { title: "黏黏黏黏", src: '/audio/10/04.mp3', duration: 200.747 },
    { title: "摇滚吧姑娘", src: '/audio/10/05.mp3', duration: 235.947 },
    { title: "不哭", src: '/audio/10/06.mp3', duration: 259.533 },
    { title: "自行浪漫", src: '/audio/10/07.mp3', duration: 241.867 },
    { title: "下一页的我", src: '/audio/10/08.mp3', duration: 349.133 },
    { title: "一直幸福", src: '/audio/10/09.mp3', duration: 252.56 },
    { title: "爱的ATM", src: '/audio/10/10.mp3', duration: 215.307 },
  ],
  // 14 CYNDILOVES2SING 爱。心凌
  13: [
    { title: "在青春迷失的咖啡馆", src: '/audio/14/01.mp3', duration: 218.097 },
    { title: "披着羊皮的狼", src: '/audio/14/02.mp3', duration: 201.527 },
    { title: "爱的重量", src: '/audio/14/03.mp3', duration: 214.474 },
    { title: "生命中的美好缺憾", src: '/audio/14/04.mp3', duration: 248.286 },
    { title: "教海鸥飞行的猫", src: '/audio/14/05.mp3', duration: 214.738 },
    { title: "劈你的雷正在路上", src: '/audio/14/06.mp3', duration: 221.072 },
    { title: "大眠", src: '/audio/14/07.mp3', duration: 239.555 },
    { title: "到处不存在的我", src: '/audio/14/08.mp3', duration: 261.219 },
    { title: "房客", src: '/audio/14/09.mp3', duration: 192.647 },
    { title: "沉睡的森林", src: '/audio/14/10.mp3', duration: 218.27 },
  ],
  // 16 BITE BACK
  15: [
    { title: "最想你的", src: '/audio/16/01.mp3', duration: 258.25 },
    { title: "BITE BACK", src: '/audio/16/02.mp3', duration: 210.8 },
    { title: "对赌", src: '/audio/16/03.mp3', duration: 260.439 },
    { title: "SUGAR HIGH", src: '/audio/16/04.mp3', duration: 159.2 },
    { title: "言不由衷", src: '/audio/16/05.mp3', duration: 299.561 },
    { title: "浮夸", src: '/audio/16/06.mp3', duration: 235.875 },
    { title: "一律建议分手吧", src: '/audio/16/07.mp3', duration: 175.875 },
    { title: "感情用事", src: '/audio/16/08.mp3', duration: 237.125 },
    { title: "人间遇见", src: '/audio/16/09.mp3', duration: 195.625 },
    { title: "忘了说，你已经很好了", src: '/audio/16/10.mp3', duration: 238.336 },
  ],
}

export function getAlbumTracks(albumIndex: number): Track[] | undefined {
  return ALBUM_TRACKS[albumIndex]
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
