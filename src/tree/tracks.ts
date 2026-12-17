// 《爱你》专辑曲目（顺序来自专辑内页），音频使用 QQ 音乐导出的 V0 MP3
// duration 为音频实际时长的初始值；播放时还会用 <audio> 的元数据校准
export type Track = {
  title: string
  src: string
  duration: number
}

export const LOVE_ALBUM_TRACKS: Track[] = [
  { title: '爱你', src: '/audio/02/01.mp3', duration: 219.63 },
  { title: '月光', src: '/audio/02/02.mp3', duration: 245.71 },
  { title: '明天见', src: '/audio/02/03.mp3', duration: 257.96 },
  { title: '恋爱节奏', src: '/audio/02/04.mp3', duration: 269.71 },
  { title: '糖罐子', src: '/audio/02/05.mp3', duration: 277.49 },
  { title: '爱的套餐', src: '/audio/02/06.mp3', duration: 204.91 },
  { title: '第一次爱的人', src: '/audio/02/07.mp3', duration: 233.21 },
  { title: '抱着你哭', src: '/audio/02/08.mp3', duration: 284.55 },
  { title: '心心相印', src: '/audio/02/09.mp3', duration: 229.77 },
  { title: '羽毛', src: '/audio/02/10.mp3', duration: 235.48 },
]
