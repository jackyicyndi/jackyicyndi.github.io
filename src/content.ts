// 全站内容都在这里，改文字不用碰组件。

export const site = {
  kicker: 'FOR CYNDI',
  title: '爱是永恒，凌是唯一',
}

// 照片环里的图片（首页雪碧图共 60 张，组件按顺序循环取用）。
// 换成你自己的照片：把文件放进 public/photos/ 并重新生成雪碧图。
export const photos: string[] = Array.from(
  { length: 60 },
  (_, i) => `/photos/${String(i + 1).padStart(3, '0')}.webp`,
)

// 圣诞树上的 17 张专辑封面
export const albums: string[] = Array.from(
  { length: 17 },
  (_, i) => `/albums/${String(i + 1).padStart(2, '0')}.webp`,
)

export type LinkItem = {
  label: string
  icon: string
  href?: string
  flip?: boolean
  backLabel?: string
}

export const links: LinkItem[] = [
  {
    label: 'jacky 微博',
    icon: '/icons/sinaweibo.svg',
    flip: true,
    backLabel: '维护中😎',
  },
  { label: '王心凌微博', icon: '/icons/sinaweibo.svg', href: 'https://weibo.com/u/1504965390' },
  {
    label: '王心凌工作室',
    icon: '/icons/sinaweibo.svg',
    href: 'https://weibo.com/u/7756529615',
  },
  {
    label: '王心凌 Instagram',
    icon: '/icons/instagram.svg',
    href: 'https://www.instagram.com/cyndiloves2sing/',
  },
  {
    label: '王心凌 QQ 音乐',
    icon: '/icons/qqmusic.svg',
    href: 'https://y.qq.com/n/ryqq_v2/singer/003RVAdJ1YT5AI',
  },
  {
    label: '王心凌 Spotify',
    icon: '/icons/spotify.svg',
    href: 'https://open.spotify.com/artist/3AroL2oDPiAnMpTmIQv3KP',
  },
  {
    label: '王心凌 YouTube',
    icon: '/icons/youtube.svg',
    href: 'https://www.youtube.com/@cyndiwang_official',
  },
]
