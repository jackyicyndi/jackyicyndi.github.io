# 王心凌应援站 · 项目说明

> 给新对话/AI 的快速入口：先读这份 README 了解现状；按时间顺序的完整变更记录见 [`HANDOFF.md`](HANDOFF.md)。本项目已有大量历史，不需要重新从头翻记录。

- 线上地址：<https://jackyicyndi.github.io/>
- 仓库：<https://github.com/jackyicyndi/jackyicyndi.github.io>
- 本地项目：`E:\DeepSeekHarness\site`
- 本地预览：<http://127.0.0.1:5173/>
- 最近更新时间：2026-12-19

## 一句话

给王心凌做的应援主页：黑底星空、粉色极光、60 张照片组成的环形照片墙，以及一棵可以开盒、拖磁带、播放专辑音频的 3D 星河圣诞树。

## 当前页面与功能

### 首页

- 星空背景 + 极光背景。
- 中央标题：「爱是永恒，凌是唯一」，副标题「FOREVER LOVE」。
- 60 张照片组成的照片流：
  - 使用一张 10×6 的雪碧图 `public/sprite.webp`，整页只发一个图片请求。
  - 桌面 4 行、手机 3 行；可拖动，自动横向循环。
- 7 个官方/相关链接：
  - 上排：jacky 微博、王心凌微博、王心凌工作室、王心凌 Instagram。
  - 下排：王心凌 QQ 音乐、王心凌 Spotify、王心凌 YouTube。
  - **“jacky 微博”已经不是超链接**：点击后 3D 翻面，背面显示「维护中😎」，再点翻回正面。
- 右下角进入圣诞树的按钮是蓝鲸小怪兽贴纸，不是原来的圆形箭头。
- 最新换图：
  - 当前第 58 张照片是 `006bPuzAgy1ik65xss40mj30k80qomzz.jpg`。
  - 原先该位置是“王心凌、4🥚、郑秀妍粉嫩舞台造型🌸…”那张图。
  - 照片源目录：`E:\Desktop\网页\60`。
  - 顺序由 `scripts/photo-order.json` 固定，`scripts/import-photos.py` 会按该清单导入，避免文件名改动导致整排照片重新排序。
  - 雪碧图背景 URL 带版本号 `/sprite.webp?v=20261219-02`，防止浏览器偷用旧缓存。

### 加载界面（进入圣诞树页时）

- 文案：**CYNDI正在录音**。
- 文案下方横排 5 个小怪兽，按从左到右顺序依次高亮/跳动。
- 5 个加载图标已经内联为 96px 的 data URI（`src/components/monsterAssets.ts`），不依赖网络请求，避免网络慢时只显示蓝鲸。
- 圣诞树会等待以下内容全部就绪后才挂载：
  - `WinterTree` 代码块；
  - 17 张 `case-*.webp` 盒面；
  - 17 张 `tape-*.webp` 磁带；
  - 17 张 `lidback-*.webp` 内页；
  - `tray.webp` 托盘。
- 加载逻辑在 `src/tree/loadTreePage.ts`；首页空闲 2 秒后会开始提前加载，避免翻页后长时间等待。

### 圣诞树页

- 3D 场景：圣诞树、飘雪、光粒子、金色丝带、挂饰、树顶水晶球/星芒。
- 圣诞树生成动画 + 镜头推拉/自动旋转；生成时间轴按 1.2 倍速播放，实际约 11.8 秒完成（`TREE_CONFIG.intro.timeScale`）。
- 17 张专辑盒作为树上挂饰，全部可打开：
  - 打开后显示盒内页（专辑照片 + 曲目表）和小磁带；
  - 可将小磁带拖进树底/播放器里的粒子收录机；
  - 松手在收录机区域后进入全屏粒子转场，跳转到播放器界面。
- 树上专辑的显示门禁：
  - 17 张封面 + 17 张内页 + 17 张磁带 + 托盘全部加载/解码完成后，整个专辑组才显示；
  - 避免出现打开黑块或半成品。
- 右下角有「重播星河」「消散/聚合」控制。
- 3D 场景在播放器界面打开后会停止逐帧渲染（`frameloop="never"`），避免播放器层和树同时消耗性能。

### 播放器

- 粒子收录机：Canvas 2D 绘制收录机点阵、封面、VU 指针、按钮、音量推子。
- 进度条：粒子波形 + 可拖动进度条。
- 控制：上一首、快退 15 秒、播放/暂停、快进 15 秒、下一首；音量推子；返回按钮；Esc 返回。
- 播放器中间下方两行文字：
  - 第一行：当前专辑名。
  - 第二行：三首歌名切换栏。
    - 当前播放曲居中、字号大一号、暖金色高亮，颜色与进度条一致。
    - 左右分别是上一首/下一首，普通字号、较暗。
    - 支持左右拖动浏览；**拖动只改变中间浏览位置，不自动切歌**。
    - **点击任意歌名才播放并居中**；拖动松手后必须再点一下。
    - 第一首/最后一首两侧留空，不循环。
    - 桌面端长歌名自动换两行，避免被截断。
- 代码位置：
  - `src/tree/PlayerOverlay.tsx`
  - `src/tree/TrackSwitcher.tsx`
- 测试调试 URL：
  - `/?skipIntro=1&player=1`：直接打开第一张可播放专辑（记得把页面滚到第二页，树页才会挂载）。
  - `/?skipIntro=1&openCard=13`：打开指定专辑盒（序号 0-based）。

## 内容与资产现状

### 专辑与音频

- 共 **17 张专辑、170 首歌**，全部已接入播放器。
- 当前音频是 `public/audio/` 下编号 01–17 的目录，每张按 `01.mp3`、`02.mp3`…。
- 音频版本：
  - 14 张为 V7；
  - 3 张未重制，保持 V5：`04 閃耀 2005`、`07 Red Cyndi 2008`、`08 美麗的日子`。
- 当前体积约 **536.8 MB**。
- 源文件：`E:\Desktop\歌曲`。
- 曲目数据：
  - `scripts/album-data.json`：专辑的顺序、文件夹、标题和曲目顺序；当前 song/album 名已转繁体。
  - `scripts/audio-durations.json`：浏览器读出的实际曲目时长。
  - `src/tree/tracks.ts`：运行时使用的 17 张专辑/170 首曲目和专辑标题表（`ALBUM_TRACKS`、`ALBUM_TITLES`、`getAlbumTitle`）。
- 规则：
  - 源文件名里可能带 `-王心凌`、`王心凌 -`、`(V7)`、`(V5)`、`(V0)` 等标识；这些只用于识别音频，不会出现在界面歌曲名里。
  - 歌名/专辑名已用 OpenCC 从简体转为繁体（标准繁体用字，不做台湾用词替换）。
  - 17 张 `lidback-XX.webp` 已用繁体曲目表重新生成；盒面/封面/磁带原图未改。

### 小怪兽贴纸

- 用户提供的五张大图经抠图、去水印、去参考圆环、重建白边后，存为透明 WebP：
  - `public/monsters/crown.webp`（黄冠）
  - `public/monsters/planet.webp`（珊瑚星球）
  - `public/monsters/whale.webp`（蓝鲸，首页入口）
  - `public/monsters/candy.webp`（粉糖）
  - `public/monsters/heart.webp`（蓝心）
- 首页入口使用完整 256px 蓝鲸。
- 加载等待界面使用 96px data URI 版本，全部立即显示并依次高亮。
- 用户明确否定了之前手绘的 SVG 小怪兽；不要重新用旧 SVG 版本。

### 专辑贴图

- 17 张专辑的封面/盒面/磁带/内页/托盘在 `public/albums/`。
- 当前 17 张内页曲目表已经显示繁体；封面原图没有改动。
- 生成脚本：
  - `scripts/import-songs-covers.py`（封面）
  - `scripts/render-textures.mjs`（需要本地 dev server；会生成 PNG，再手动用 Pillow 转 WebP）
  - `scripts/import-albums.py`
  - `scripts/generate-tape-art.py`
  - 模板在 `scripts/templates/`。

## 重要设计/实现细节

### 加载与资源

- `loadTreePage.ts` 用共享 Promise 同时加载：
  - `WinterTree` 代码；
  - 17 张专辑贴图。
- `TreeLoading` 等这些内容完成后才显示树。
- 首页空闲预取也在 `App.tsx` 的 2 秒定时器中调用 `loadTreePage()`。
- 播放器音频预热在 `src/tree/audioWarmup.ts`：只创建一个隐藏的 `Audio` 元素和一套共享的 `AudioContext → Analyser → Gain` 链路；选中专辑盒或开始拖磁带时预加载该专辑第一首，播放器挂载时直接复用这个元素/链路，不再次下载。关闭播放器时保留 src，仅暂停并归零。
- `PlayerOverlay` 监听 `loadstart / canplay / waiting / stalled / playing`：转场结束但音频还没准备好时，时间行中间显示「音频载入中…」并自动等待 `play()` 开始；`canplay` 或 `playing` 后隐藏。
- 3D 树使用 React Three Fiber + Three.js + `EffectComposer`（Bloom + Vignette）。
- 首页/播放器粒子层使用 Canvas 2D，统一由 `src/lib/deviceProfile.ts` 控制移动端和色深性能档位。

### 性能档位（2026-12-19 降档后）

`src/tree/config/treeConfig.ts`：

- `high`（桌面）：
  - 树叶 74000
  - 雪花 1200
  - DPR 上限 1.75
- `smooth`（手机/粗指针/窄屏）：
  - 树叶 32000
  - 雪花 650
  - DPR 上限 1.35

`src/tree/WinterTree.tsx`：

- high：Bloom 强度 0.66、阈值 0.79、半径 0.52；曝光 0.96。
- smooth：Bloom 强度 0.5、阈值 0.82、半径 0.45；曝光 0.92。

2D 粒子：

- 桌面 DPR 上限 1.75、手机 1.3（`getEffectDpr()`）。
- 转场粒子：桌面保留约 3/4 的点，手机保留 1/2。
- 极光粒子：桌面 120、手机 90。
- 星空、收录机、进度条、按键、推子、树底粒子场都共用新的 DPR 上限。
- 注意不要轻易把这些降档改回 2/2 或大幅增加粒子，用户此前反馈过卡顿，并明确要求手机端再降档。

### 播放器音频响应（VU / 进度条跳动）

- `AnalyserNode` 仍用 `fftSize = 256`、`smoothingTimeConstant = 0.72`；没有增加粒子或渲染层。
- 每帧时域波形计算 RMS，转成 dB 后映射到 0–1 的响度（约 `-48 dB ~ -6 dB`）；频谱计算正向通量（相邻帧增量，低频略加权）作为节拍 onset。
- `targetPulse = min(1, level * 0.72 + onset * 0.48)`；按 dt 平滑，attack 22/s、release 5.5/s（自适应帧率）。不再使用旧的 `rms * 4.5` 线性放大。
- VU 表指针直接使用 `pulse`（不要乘回 1.9）；进度条 `beat = min(1, pulse * 1.15)`、`env = min(1.7, pulse * 1.6)`。
- 背景光斑不使用 VU 的整体响度，单独使用 onset 节拍包络：`beatTarget = min(1, onset * 1.25)`，attack 90/s、release 4.2/s，写入 `auroraPlayback.pulse`；`AuroraBackdrop` 再按 dt*16 跟随，`clusterBeat = min(1, pulse * 1.35)`。实测《當你》5/95/190 秒段 `clusterBeat` 峰值约 0.70–0.74；即使副歌整体很大声，鼓点仍会让背景光斑明显鼓动。
- 音量推子控制分析器之后的 `GainNode`（`analyser → gain → destination`），`audio.volume = 1`，默认 gain 0.2；这样开大音量只改变响度，不会把跳动推到满格。浏览器自带的 `<audio>` 音量不再作为推子使用。
- 真实歌曲《當你》不同时间点采样 150 帧：`pulse` 平均约 0.46–0.64，最高约 0.56–0.71；target 达到 1.0 的帧仅约 0.7%。不是常量满格。

### 交互约束

- 开场加载门禁等待条：所有盒内内容加载完才显示专辑组；不要改回“逐张出现”。
- 需要重绘树上专辑/曲目贴图时，先确认新数据，再运行纹理脚本并转 WebP。
- 玩家跳转：
  - 从树上的磁带拖到收录机区域，触发全屏粒子转场；
  - 播放器里的歌名栏拖动只是浏览，点击才切歌；
  - 不要把“拖动松手”改成自动播放。
- 首页 jacky 微博卡是按钮，不再跳转外链；点击翻面显示维护中，再点翻回。
- 图片/资源更新后注意缓存版本号（`PhotoStream.tsx` 里的 `SPRITE_URL`）。

## 代码结构

```text
src/
  App.tsx                      页面结构、首页照片/链接/入口、树懒加载、预取
  content.ts                   全站文案、照片路径、专辑路径、链接
  styles.css                   全站样式（含首页 chip、翻转、加载界面、树/播放器样式）
  main.tsx                     React 入口
  components/
    PhotoStream.tsx            60 张照片环形滚动（sprite）
    Starfield.tsx              首页星空/流星 Canvas
    AuroraBackdrop.tsx         极光背景
    TreeLoading.tsx            CYNDI正在录音加载界面
    monsterAssets.ts           五个小怪兽的加载/入口图片
  lib/
    albumColor.ts              专辑封面主色提取
    auroraPlayback.ts          极光播放联动状态
    deviceProfile.ts           手机检测、2D 粒子 DPR 上限
  tree/
    WinterTree.tsx             3D 树场景入口、Bloom、播放器/转场状态
    PlayerOverlay.tsx          播放器界面、音频、进度、VU、切歌
    TrackSwitcher.tsx          专辑名 + 三首歌名、拖动浏览、点击播放
    TransitionParticles.tsx    树→播放器全屏粒子转场
    tracks.ts                  当前 17 张专辑曲目 + 专辑标题
  loadTreePage.ts            树代码 + 专辑资源预加载门禁
  audioWarmup.ts             共享播放器 Audio/AudioContext/预加载第一首
  media.ts                   默认媒体条目
    config/treeConfig.ts       画质、粒子数量、树/相机参数
    boombox/                   粒子收录机/进度条/按键/推子/树底粒子场
    components/                树冠、树叶、星星、挂饰、开盒、相机等
public/
  photos/                      60 张 240×312 WebP 照片
  sprite.webp                  2000×1560，10×6 照片雪碧图
  albums/                      17 张封面/盒面/磁带/内页/托盘
  audio/                       17 张专辑共 170 首 MP3
  icons/                       官方链接图标
  monsters/                    五张透明贴纸
scripts/
  album-data.json              17 张专辑、曲目顺序（繁体）
  audio-durations.json         170 首曲目时长
  photo-order.json             60 张首页照片显示顺序
  import-photos.py             照片导入（读取 photo-order.json）
  gen-sprite.py                重生成雪碧图
  audio-all-durations.mjs      读取所有音频时长（需本地 dev server）
  audio-playback-test.mjs      播放/切歌/自动下一首回归
  multi-album-drop-test.mjs    17 张专辑拖磁带进播放器回归
  render-textures.mjs          生成专辑盒/内页/磁带/托盘 PNG
  ...                          其它截图、布局、交互测试脚本
```

## 本地运行

本机工具：

- Node：`C:\Users\jacky\nodejs\node.exe`
- Chrome（截图/自动化）：`C:\Program Files\Google\Chrome\Application\chrome.exe`
- Python（Pillow 图片处理）：`C:\Users\jacky\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`

项目本身在 E 盘：

```powershell
cd E:\DeepSeekHarness\site
npm.cmd run dev -- --host 127.0.0.1
```

打开 <http://127.0.0.1:5173/>。

生产构建：

```powershell
npm.cmd run build
```

部署：

- 推送到 GitHub `main` 分支后，`.github/workflows/deploy.yml` 自动构建并发布到 GitHub Pages。
- 仓库：<https://github.com/jackyicyndi/jackyicyndi.github.io>
- GitHub 在部分时段访问不稳定，push 可能 Connection reset；重试即可，之前有多次重试成功的记录。

## 验证脚本

本地 dev server 启动后，可运行：

```powershell
node scripts/audio-playback-test.mjs
node scripts/multi-album-drop-test.mjs
node scripts/audio-all-durations.mjs
```

- `audio-playback-test.mjs`：检查播放/暂停、±15s、上一首/下一首、自动下一首、末首结束暂停。
- `multi-album-drop-test.mjs`：检查 17 张专辑磁带拖进播放器并自动播放（耗时较长）。
- `audio-all-durations.mjs`：读取当前站点所有音频的实际时长并写回 `audio-durations.json`。
- 注意这些脚本默认访问 `http://127.0.0.1:5173/`；需要 dev server 正在运行。

截图和临时测试产物应放在 `E:\DeepSeekHarness\site-artifacts`，不要写回 C 盘。

## 最新验证状态（2026-12-20）

- `tsc --noEmit` 通过。
- `npm.cmd run build` 通过（仅有 Vite 常规的 chunk 体积提示）。
- 音频预热已验证：`?openCard=1` 在播放器未挂载时只发一次 `/audio/02/01.mp3` 请求并达到 readyState 4；进入播放器复用同一元素和 AudioContext（只 1 个实例、只 1 次 MP3 请求）。`音频载入中…` 在 waiting/未就绪时出现、playing/canplay 后消失；播放器回归测试通过。
- 音频响应修复后重新通过播放器播放/暂停、±15s、切歌、自动下一首、末首停止回归；音量推子已验证会改变 post-analyser GainNode（20→100→0），`audio.volume` 保持 1，分析器在增益之前。
- 首页 flip 芯片、照片雪碧图第 58 格、特效降档后的树页、手机/横屏布局、播放器回归已检查。
- 17 张专辑全量拖放回归曾在音频补齐时通过；后续特效降档后仅重新跑了播放器回归和截图检查，若做重大改动建议再跑一遍。

## 下一步待办：30 秒网站宣传片

用户希望做一个用于抖音/B站的成品短片，**不是给网站新增功能/模式**：

- 时长：30 秒。
- 平台：抖音（竖屏 9:16）和/或 B站（横屏 16:9），平台优先级待用户确认。
- 要求：运镜丝滑，展示网站功能与特效，重点包括照片墙、jacky微博翻面、圣诞树、开盒/拖磁带/粒子转场、播放器与歌名切换。
- 实现方式：一次性本地录制/自动化+剪辑；不改线上站、不保留影片模式。
- 成本控制：先出镜头脚本和低成本方案，再录制；不要反复大规模重渲染。
- 配乐待用户选（可用站内某首歌片段）；是否需要旁白/字幕也待确认。
- 参考方向：30 秒高光混剪，前几秒首页，接着树、开盒、播放器，最后标题/网址收尾。

## 对新对话/助手的工作提醒

- 用中文回答，内部思考也尽量用中文。
- 没有用户的直接指令，先回答问题，不要擅自大改。
- 项目的网站内容都放在 E 盘：
  - 源码：`E:\DeepSeekHarness\site`
  - 素材归档：`E:\DeepSeekHarness\site-artifacts`
  - 音频源文件：`E:\Desktop\歌曲`
  - 首页照片源：`E:\Desktop\网页\60`
- **不要往 C 盘写网站文件、截图或临时测试产物。** 新会话如果默认工作区还是 C 盘，先让用户或助手切换到 `E:\DeepSeekHarness\site`。
- 不要主动修改音频或重新编码；音频改动必须等用户明确指令。
- 不要把之前用户否定的方案改回去：
  - 手绘 SVG 小怪兽（已改用用户提供的贴纸图）。
  - 树上专辑逐张出现的加载方式（现在是全部加载后整体显示）。
  - 播放器歌名栏拖动松手自动播放（现在是只浏览，点击才播放）。
  - 网站内加影片模式（用户只要独立视频）。
- 不要额外购买/绑定付费域名。
- 用户重视加载速度和手机端性能；新增特效前先考虑性能档位和 DPR 上限。
- 大面积改动后至少跑：
  - `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`
  - `npm.cmd run build`
  - 必要的浏览器截图/播放器回归。
- 如果用户要求“上传”，提交并推送到 GitHub 后，等待 GitHub Actions 部署成功，并核对线上页面资源。
- 历史细节多，按需读 `HANDOFF.md` 相关章节，不必整份照做。
