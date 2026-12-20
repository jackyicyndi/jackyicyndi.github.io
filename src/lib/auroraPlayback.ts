import type { RGB } from './albumColor'

// 播放器写入、极光背景读取的实时状态。
// active：正在播放（整团极光扩大、变亮）；clustered：播放器打开（极光汇集成团状）；
// color：当前专辑封面主色；pulse：音频节拍包络（只用于播放器页的团状极光鼓动）。
export const auroraPlayback: {
  active: boolean
  clustered: boolean
  color: RGB | null
  pulse: number
} = {
  active: false,
  clustered: false,
  color: null,
  pulse: 0,
}
