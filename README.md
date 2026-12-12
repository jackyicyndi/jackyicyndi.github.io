# 我的网站

一个用 **React + Vite + TypeScript** 搭的个人网站起点。

## 怎么跑起来

**最简单**：双击 `start.cmd`，然后浏览器打开 http://localhost:5173 。

> Node.js v26.15.0 已装在 `C:\Users\jacky\nodejs`，并加入了用户 PATH，新开的终端可以直接用 `node -v` 验证。

也可以手动：

```bash
npm install     # 第一次跑之前执行一次，下载依赖
npm run dev     # 启动本地预览
```

改代码会自动刷新，不用手动重启。

## 怎么改内容

所有文字都在 **`src/content.ts`** 里：

- `name` — 你的名字
- `tagline` — 一句话介绍
- `links` — GitHub / B 站 / 邮箱等链接
- `about` — 「关于我」的段落
- `projects` — 作品列表（标题、描述、标签、链接）

只改这个文件，不用动 `App.tsx` 和 `styles.css`。

## 想换风格

配色在 `src/styles.css` 顶部的 `:root` 里，改 `--accent`、`--accent-2` 两个颜色值，整站色调就变了。

## 打包上线

```bash
npm run build    # 产物输出到 dist/ 目录
npm run preview  # 本地预览打包后的效果
```

把 `dist/` 里的文件传到任何静态托管上即可：

| 平台 | 做法 |
| --- | --- |
| GitHub Pages | 提交到仓库，在 Actions 里发布 `dist/` |
| Cloudflare Pages | 连接仓库，构建命令 `npm run build`，输出目录 `dist` |
| Vercel / Netlify | 同上，自动识别 Vite 项目 |

## 常见问题

**端口被占用？** 本项目固定用 5173。如果提示端口被占，先把之前开的预览窗口关掉，或者改 `vite.config.ts` 里的 `port`。

**改了文字但页面没变？** 确认保存了文件，再看终端里有没有报错；热更新偶尔失效时刷新一下浏览器即可。

## 目录结构

```
my-site/
├─ index.html          # 页面外壳，HTML 入口
├─ src/
│  ├─ main.tsx         # React 入口
│  ├─ App.tsx          # 页面结构
│  ├─ content.ts       # 全站文字（改这里）
│  └─ styles.css       # 样式与配色
├─ vite.config.ts      # Vite 配置
├─ start.ps1           # 一键启动本地预览
├─ scripts/screenshot.mjs  # 开发辅助：截图 + 检查手机端溢出
└─ package.json        # 依赖与脚本
```
