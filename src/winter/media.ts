// 圣诞树场景用的媒体清单（替代参考仓库的 virtual:photo-manifest 插件）
export interface MediaItem {
  url: string
  kind: 'image' | 'video'
  label: string
  posterUrl?: string
}

export const defaultMediaItems: MediaItem[] = Array.from({ length: 21 }, (_, i) => ({
  url: `/albums/case-${String(i + 1).padStart(2, '0')}.webp`,
  kind: 'image' as const,
  label: '',
}))

export const backgroundVideoItems: MediaItem[] = []
