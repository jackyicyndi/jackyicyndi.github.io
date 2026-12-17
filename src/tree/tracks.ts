// 《爱你》专辑曲目（顺序来自专辑内页），时长先按公开资料填写，接入真实音频后以音频文件信息为准
export type Track = {
  title: string
  duration: number
}

export const LOVE_ALBUM_TRACKS: Track[] = [
  { title: '爱你', duration: 219 },
  { title: '月光', duration: 245 },
  { title: '明天见', duration: 257 },
  { title: '恋爱节奏', duration: 269 },
  { title: '糖罐子', duration: 277 },
  { title: '爱的套餐', duration: 203 },
  { title: '第一次爱的人', duration: 231 },
  { title: '抱着你哭', duration: 284 },
  { title: '心心相印', duration: 229 },
  { title: '羽毛', duration: 235 },
]
