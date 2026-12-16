// 圣诞树挂饰的照片清单：E:\Desktop\专辑 里的 21 张专辑封面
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

