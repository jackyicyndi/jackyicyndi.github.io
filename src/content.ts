// 网站里的所有文字都放在这个文件里。
// 想改名字、介绍、作品、链接，只改这里就行，不用碰页面代码。

export type Project = {
  title: string
  desc: string
  tags: string[]
  href: string
}

export const site = {
  name: '你的名字',
  eyebrow: '个人网站 · 2026',
  tagline: '一句话说清你是谁、在做什么——比如：一个喜欢折腾前端和 Minecraft 的学生。',
  intro:
    '这里是你的个人角落：自我介绍、作品、笔记，或者任何你想让人看到的东西。下面这些内容都是占位文字，改起来很简单。',

  // 首页最上面那排小按钮，可以写 GitHub、B 站、邮箱……
  links: [
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'Bilibili', href: 'https://www.bilibili.com/' },
    { label: '邮箱', href: 'mailto:you@example.com' },
  ],

  about: [
    '第一段：你在做什么、对什么感兴趣。写两三次尝试、一个爱好、一件最近在折腾的事，比写一堆形容词更有意思。',
    '第二段：你的经历或技能。比如「自学前端一年，做过 3 个小工具」「主业是设计，副业写代码」——具体一点，别人更容易记住你。',
  ],

  projects: [
    {
      title: '项目一',
      desc: '这个项目解决了什么问题，用了什么技术，有什么值得一提的地方。一句话说清就够了。',
      tags: ['React', 'TypeScript'],
      href: '#',
    },
    {
      title: '项目二',
      desc: '可以是网站、小程序、一个脚本、一份文档，甚至一篇文章。重要的是你能讲清它为什么存在。',
      tags: ['Python', '自动化'],
      href: '#',
    },
    {
      title: '项目三',
      desc: '没有作品也没关系，先写「正在做」的项目，做完再回来更新。',
      tags: ['进行中'],
      href: '#',
    },
  ],
} satisfies {
  name: string
  eyebrow: string
  tagline: string
  intro: string
  links: { label: string; href: string }[]
  about: string[]
  projects: Project[]
}
