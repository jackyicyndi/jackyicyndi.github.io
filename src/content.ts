// 全站内容都在这里，改文字不用碰组件。

export const site = {
  name: 'jackyicyndi',
  role: '一句话介绍自己',
}

// 照片环里的图片。按顺序排列，数量决定圆环的密度。
// 换成你自己的照片：把文件放进 public/photos/，再把这里的路径改成对应文件名。
export const photos: string[] = [
  '/photos/01.webp',
  '/photos/02.webp',
  '/photos/03.webp',
  '/photos/04.webp',
  '/photos/05.webp',
  '/photos/06.webp',
  '/photos/07.webp',
  '/photos/08.webp',
  '/photos/09.webp',
  '/photos/10.webp',
]

// 圆环下面那一排链接。
export const links = [
  { label: 'GitHub', href: 'https://github.com/jackyicyndi', note: '代码与项目' },
  { label: 'Bilibili', href: 'https://space.bilibili.com/', note: '视频与直播' },
  { label: '邮箱', href: 'mailto:hello@example.com', note: '有事联系' },
]
