# 项目交接说明（HANDOFF）

> 新会话先读 [`README.md`](README.md) 了解当前状态、结构和工作规则；本文件保存按时间顺序的详细变更记录，按需查阅，不必整份照做。

## 一句话

给王心凌做的应援主页：黑底星空、极光、60 张照片的照片墙、3D 星河圣诞树、17 张可开盒的专辑、粒子收录机和播放器。

- **线上**：https://jackyicyndi.github.io
- **仓库**：https://github.com/jackyicyndi/jackyicyndi.github.io
- **本地**：`E:\DeepSeekHarness\site`

## 技术栈

React 18 + TypeScript + Vite 5。无后端，纯静态，GitHub Pages 托管，推送即自动构建发布。

```
src/
  App.tsx                页面结构：标题区 / 照片区 / 链接区
  content.ts             全站文案与链接（改文字只改这里）
  styles.css             全部样式
  components/
    Starfield.tsx        星空 canvas：星星 + 流星
    PhotoStream.tsx      照片墙：四行滚动、拖动、边缘淡出
public/
  sprite.webp            80 张照片拼成的雪碧图（唯一图片请求）
  photos/                原始单张照片（001.webp ~ 080.webp）
  icons/                 微博 / Instagram / QQ音乐 / Spotify / YouTube 图标
scripts/
  gen-photos.py          生成占位照片
  gen-sprite.py          把 photos/ 拼成 sprite.webp
.github/workflows/deploy.yml   推送到 main 自动部署
```

## 当前效果参数

| 项目 | 值 | 位置 |
|---|---|---|
| 标题 | 爱是永恒，凌是唯一 | `content.ts` 的 `site.title` |
| 副标题 | FOREVER LOVE | `App.tsx` 里写死 |
| 眉标 | FOR CYNDI | `content.ts` 的 `site.kicker` |
| 行数 | 4 行（手机 3 行） | `PhotoStream.tsx` 的 `rows` |
| 照片循环 | 四行共用 80 张序列，起点各错开 20 张，每行独立回绕 | `PhotoStream.tsx` 的 `stride` |
| 滚动速度 | 32 / 42 / 36 / 46 px/s（四行不同速） | `SPEEDS` |
| 首尾行透明度 | 55% / 100% / 100% / 28% | `ROW_OPACITY` |
| 两侧淡出宽度 | 160px | `EDGE_FADE` |
| 拖动 | 按住左右拖，松手带惯性 | `state.velocity = dx * 16` |
| 星星数量 | 约 380 颗（1440×900） | `Starfield.tsx` 的 `w*h/3400` |
| 星星分布 | 60% 外围 + 40% 上下空白带 | `buildStars` 里的极坐标逻辑 |
| 流星 | 每 1.2–3.4 秒一颗 | `nextMeteorAt = now + 1200 + ...` |
| 背景 | 纯黑 #000，无星云 | `styles.css` |

## 换照片（三步）

1. 照片放进 `my-site\public\photos\`，命名 `001.webp`、`002.webp` …… `080.webp`
   - 建议统一竖构图 3:4（如 900×1200），比例不同会被裁边
   - 张数不是 80 的话，同时改 `content.ts` 里 `photos` 的 `length`
2. 在 `my-site` 目录运行（用 DSH 自带的 python）：
   ```powershell
   python scripts/gen-sprite.py
   ```
3. 提交推送：
   ```powershell
   git add -A
   git commit -m "换成真实照片"
   git push
   ```

## 发布流程

`git push` → GitHub Actions 自动 `npm install` + `npm run build` + 发布到 Pages，约 1–2 分钟生效。

查看进度：仓库 Actions 页，或调
`https://api.github.com/repos/jackyicyndi/jackyicyndi.github.io/actions/runs?per_page=1`

## 这台机器的环境坑（重要）

1. **没有全局 Node**：真实的 Node 装在 `C:\Users\jacky\nodejs`，已加入用户 PATH（`node -v` 应显示 v26.15.0）。
2. **没有全局 Git**：Git 是便携版，在 `C:\Users\jacky\git\cmd\git.exe`，也已加入用户 PATH。
3. **PowerShell 执行策略是 Restricted**：所以 `npm.ps1` / `npx.ps1` 被改名为 `.disabled`，`npm` 走 `npm.cmd`。启动脚本用 `start.cmd`，不要用 `.ps1`。
4. **Steam++ / Watt Toolkit 加速器会破坏 git**：它把 github.com 劫持到 127.0.0.1 并做中间人；开着的时候 `git push` 报证书错误。**用 git 前先把它关掉**（关闭后它会自动还原 hosts）。
5. **github.com 偶发 TLS/连接重置**：这个网络下常见，`git push` 失败就重试几次，通常第二次就成功。

## 常用命令

```powershell
cd E:\DeepSeekHarness\site
npm run dev        # 本地开发 http://localhost:5173
npm run build      # 构建到 dist/
npm run preview    # 预览构建产物
```

## 待办

- [ ] 用王心凌的真实照片替换 80 张占位图
- [ ] 需要的话挂自定义域名（现在用的是免费的 `jackyicyndi.github.io`）
- [ ] 链接已全部指向官方账号，无需再改

## 历史决策记录

- 最初是深色博客单页 → 白板风格 → 3D 照片球 → 3D 圆柱环 → **最终定为平面横向照片流**（用户明确要平的）
- 粒子特效做过三版（CSS 点阵遮罩 / canvas 边缘粒子 / 照片碎裂），**最终全部撤掉**，只保留两端透明度淡出
- 图片最初 40 张单请求 → 160 张 → 因为加载慢改成雪碧图并降到 **80 张**
- `FOREVER LOVE` 一行是后加的，位置在标题正下方
## 圣诞树页（3D 星河）—— 2026-12-16 整页重写

- 技术：从 `Feng-PH/warm-winter-christmas-tree`（MIT）**干净移植**：Three.js + R3F + Drei + Postprocessing（Bloom/Vignette）+ OrbitControls
- 源文件在 `src/tree/`：`WinterTree.tsx`（入口，场景照搬参考仓库 App 的 3D 部分）、`components/`（TreeFoliage 82k 粒子、TreeDecorations、TopStar 水晶球星、PhotoOrnaments、CosmicGenesisFX、CosmicBackdrop、OpticalFlares、CameraDirector，均为参考仓库原版文件）、`config/treeConfig.ts`（仅 `counts.ornaments` 由 24 改为 21）、`media.ts`（21 张专辑图，替代原仓库的 virtual:photo-manifest）
- 挂饰照片：`E:\Desktop\专辑` 的 21 张专辑封面 → `scripts/import-albums.py` → `public/albums/01-21.webp`，作为拍立得照片挂在树上
- 去掉：手势识别（MediaPipe / GestureController 未移植）、背景视频（WarmWinterVideoBackdrop 未移植）、三角洲素材、上传/调试 HUD
- 保留参考仓库效果：14.2 秒星河创生开场、82k 粒子（手机自动 48k 流畅档）、水晶球树顶星、镜头运镜、拖拽旋转、滚轮/双指缩放、自动旋转、点击照片放大、3 路错峰呼吸聚焦、雪、彩灯、星芒
- 右下角按钮：重播星河 / 消散·聚合；键盘 R / Space / Esc 同参考仓库；`?skipIntro=1` 跳过开场
- 适配两页结构：`WinterTree` 懒加载（翻到第二页才加载）；仅在树页可见时渲染（frameloop）；树页可见时暂停底层 Starfield 2D 动画（它被 3D 层完全挡住，同时避免合成卡顿造成偶发整帧暗闪）
- 返回照片墙：右上角 ↑ 按钮（滚轮在树页用于缩放，不再翻页）
## 2026-12-17 挂饰改成专辑壳 + 爱你(02)开盒

- 挂饰照片 → 专辑壳：`public/albums/case-01..21.webp`（透明背景竖版磁带盒，300px，`scripts/render-textures.mjs` 用 `scripts/templates/_case.html` 生成）；素材依然是 `E:\Desktop\专辑` 的 21 张封面
- 挂饰材质：`PhotoOrnaments` 里去掉拍立得白框/金边，改成 `meshBasicMaterial`（不受光照、`toneMapped=false`）直接显示贴图 = 增亮；挂饰 `baseScale` 改成参考值 × 1.15（比上一版略小一点）
- 愛你（数组索引 1，即 02）这一盒可开盒：`src/tree/components/OpenableCase.tsx`
  - 盖子绕右侧铰链翻开约 175°，露出内页 `lidback-02.webp`：专辑照片 + 曲目表（按「1 爱你、2 月光、3 明天见、4 恋爱节奏、5 糖罐子、6 爱的套餐、7 第一次爱的人、8 抱着你哭、9 心心相印、10 羽毛」的顺序）
  - 小磁带 `tape-02.webp`（方案 B：整壳就是专辑照片）
  - 盒内托盘 `tray.webp`
  - 打开后可以拖动盒体（全屏范围），小磁带也能拖到屏幕任意位置（不限制范围）
  - 拖动时通过 `src/tree/interactionState.ts` 锁住 OrbitControls（`CameraDirector` 里每帧读取）
  - 调试：`?skipIntro=1&openCard=1` 直接打开 02 盒
- 模板文件在 `scripts/templates/`（`_case.html`、`_tray.html`、`_tape.html`、`_lidback.html`），重新生成贴图：`node scripts/render-textures.mjs`（需要先起 dev server，再手动用 Pillow 把 PNG 转成 webp——当前的转换命令没有包进脚本）

## 2026-12-17 树底粒子收录机 + 拖放转场 + 播放器界面（音频未接）

- **树底光粒子收录机**（图一造型）：`src/tree/boombox/shape.ts` 点阵 + `src/tree/boombox/ParticleBoombox.tsx`（Canvas 2D 光粒子，叠加发光）；固定屏幕下方居中 `.tree-boombox`，和树共用开场时间轴（`smootherstep(4.4, 10.6, introTimeRef)`）一起由光粒子汇聚成形。播放器界面复用同一个组件放大。
- **开盒后镜头继续转**：`CameraDirector` 里 `autoRotate` 改为每帧判断，开盒不再暂停旋转；只有实际拖盒子/拖磁带时由 `interactionState.lockOrbit` 暂停旋转并锁住 OrbitControls，松手恢复。选中的盒子/照片改为悬在镜头正前方、正对镜头（`PhotoOrnaments`），树在背后继续转。
- **拖放**：只有 02《爱你》可开盒（其他 20 张按用户要求暂不做）。小磁带拖进收录机区域（DOM 矩形 + 外扩判定）松手 → 进入播放器界面；拖动中用 `onTapeDragMove` 给收录机加 `.is-hover` 高亮。
- **播放器界面** `src/tree/PlayerOverlay.tsx`：放大的粒子收录机，专辑封面画在中间磁带仓；控件只有：播放/暂停、进度条、快退/快进 15s、快退/快进 60s；播完自动暂停；「← 返回」或 Esc 回树页，同时重置盒子（`selectedCardIndex = null`，合上归位）和播放器（空）。
- **音频未接**：进度/±15s/±60s 目前用 180s 占位时长模拟（`PLACEHOLDER_DURATION`），接上《爱你》的音频文件后替换成真实播放。
- 调试：`?skipIntro=1&openCard=1` 打开 02 盒；`?player=1` 直接看播放器界面。
- 回归：新增粒子收录机 Canvas 后再测高帧率抓帧（467 帧）没有暗闪，`scripts/flicker-check.mjs` + Python 分析。

## 2026-12-17（二）粒子收敛、左侧摆放、拟物按钮、指针联动、散开→聚拢转场

- 树页粒子收录机改到**画面左侧**（`.tree-boombox`：left + top 52%，宽度 clamp(190px, 21vw, 310px)），不再挡树；手机端挪到左下角。
- **去掉逐点闪烁**：`ParticleBoombox` 原来每个点随机高频 alpha 闪烁（0.72±0.28）很晃眼，改成整体慢呼吸（0.98±0.02、0.7rad/s）。高帧率回归：587 帧，0 暗帧。
- 播放器按钮改成**拟物化收音机按键**：银色金属键帽（渐变、倒角、下沉阴影、按下去的位移）、中间是黑色播放/暂停键；进度条改成金属滑块 + 琥珀色填充；时间文字改琥珀色。
- 粒子收录机的**橙色指针改为动态绘制**（`value` prop 0..1），随播放进度在刻度盘上左右移动；`shape.ts` 里原来静态的橙针已删除。播放器界面把 `time / duration` 传进去。
- **散开→聚拢转场**：
  - 松手放进收录机：3D 盒子立即隐藏（`PhotoOrnaments` 新增 `hideSelected`），树底收录机里显示专辑封面（`albumCover={scatterAlbum}`）；0.8s 内收录机/专辑 progress 1→0，粒子散开
  - 散开结束切到 `PlayerOverlay`（背景 0.45s 淡入），粒子从散开位置 0→1 聚拢（1.15s，`getGatherProgress`），专辑封面随进度浮现；控件延迟 0.85s 淡入
  - 返回依旧重置盒子（selectedCardIndex=null）与播放器
- 音频仍为 180s 占位时长模拟（`PLACEHOLDER_DURATION`），接音频后替换。
- 新增测试脚本：`transition-test.mjs`、`transition-cast.mjs`、`player-controls-test.mjs`、`gather-test.mjs`（验证指针移动、播完自动暂停）。

## 2026-12-17（三）播放器按键改为光粒子实体键

- 播放界面的 5 个按钮从 HTML/CSS 拟物键改成**光粒子画的实体键**：`src/tree/boombox/keysShape.ts`（键帽轮廓、倒角、厚度线、高光、填充微光、双三角快退/快进图标、7 段数码管风格的 60/15 数字、播放三角/暂停双条）+ `src/tree/boombox/ParticleKeys.tsx`（Canvas 2D 光粒子绘制）。
- 按键交互：透明 HTML 热区覆盖在 Canvas 上（grid 五列），`pointerdown` 触发键帽下沉 0.018 + 变亮 180ms 的按下动画；hover 变亮；播放状态切换时中央键在 ▶/❚❚ 之间切换（`playing` prop）。
- 布局：`.player-keys` 宽 min(620px, 78vw)，宽高比 1/0.17；`.player-stage` 最大宽度改 74vh；移除旧的 `.player-btn*` 样式。进度条仍是 HTML 金属滑块，橙色指针仍随进度在收录机刻度盘上移动。
- 音频仍为 180s 占位；验证：点击粒子键暂停/播放、±15s、±60s 正常；移动端布局正常。

## 2026-12-17（四）粒子加密 + 星点呼吸 + 满屏散开/聚拢 + 精简播放器页

- **粒子加密**：`shape.ts` 的线段/圆弧采样间距统一 ×0.6；机身灰尘 250→640、喇叭网 120→280、高光 26→60；`keysShape.ts` 采样 ×0.58、按键灰尘 110→340、图标填充步长 0.0042→0.0028。粒子大小/透明系数收敛为共享常量（`BOOMBOX_ALPHA_SCALE=0.7`、`BOOMBOX_RADIUS_SCALE=0.68`、`BOOMBOX_GLOW_SCALE=3.4`），树页/播放器/转场共用。
- **星点呼吸闪烁**：新增 `boomboxSparkle(seconds, phase, speed)`：整体 3% 慢呼吸（0.55rad/s）+ 每点 10% 慢闪（0.35–1.1rad/s）；修复之前用 rAF 毫秒当弧度导致的高频闪。按键也加 6% 慢闪（0.6rad/s）。
- **满屏散开 → 满屏聚拢**：新增 `src/tree/TransitionParticles.tsx`（portal 到 body 的 fixed 全屏 canvas，z-index 60）。散开：收录机点阵从树页收录机的屏幕位置飞向全屏随机点（1.0s），专辑封面淡出；随后挂载 `PlayerOverlay`（`ready=false`，背景只淡入不缩放，保证目标位置可测），从全屏随机点聚拢到播放器收录机（1.4s），专辑封面淡入；`WinterTree` 用 `transitionPhase: idle | scatter | gather` 驱动，结束后显示播放器正式收录机与控件。转场期间树页收录机、按钮、3D 盒子隐藏；PlayerOverlay 内部的聚拢进度已移除（`FORMED=1`）。
- **播放器页精简**：去掉 "NOW PLAYING / 爱你" 标题和 `.player-controls` 的半透明底板（背景/边框/内边距/阴影全去掉），只留进度条（含时间）和粒子按键；`.player-keys` 宽度 620→460，移动端 min(430px,76vw)；进度条容器宽 580。
- 手机/桌面验证：按键点击、±15/±60、播完自动暂停、返回重置（`transition-back-test.mjs`）、全屏转场（`transition-test2.mjs`、`transition-cast.mjs`）正常；高帧率暗闪回归 303 帧 0 暗帧。
- 音频仍为 180s 占位时长。

## 2026-12-17（五）树页满屏粒子场 + 曲目上一首/下一首 + 开盒放大

- **树页播放器改成满屏粒子层**：新增 `src/tree/boombox/TreePlayerField.tsx`，fixed 全屏 canvas（z-index 5，位于 3D 画布之上、页面按钮之下）。左侧 `.tree-boombox` 只保留空容器作为位置/拖放判定锚点；粒子收录机按锚点矩形映射绘制。
  - 收录机点阵在开场时从**全屏随机位置**汇聚成形（不再是本地小范围散点）。
  - 额外 700 个满屏星点粒子（慢呼吸闪烁，暖/冷色混合）始终铺满整个屏幕；随开场进度淡入；拖磁带悬停时收录机整体高亮。
  - 转场散开阶段该层以 `ambientOnly` 继续保留满屏星点，直到播放器界面挂载才卸载。
  - 用固定全屏 canvas 替换了之前在左侧盒子里的 `ParticleBoombox`。`TreePlayerField` 的绘制常量与转场/播放器共用（`BOOMBOX_ALPHA_SCALE/RADIUS_SCALE/GLOW_SCALE/boomboxSparkle`）。
- **播放器曲目**：新增 `src/tree/tracks.ts`（《爱你》10 首：爱你/月光/明天见/恋爱节奏/糖罐子/爱的套餐/第一次爱的人/抱着你哭/心心相印/羽毛，时长先按公开资料填，接真实音频后以音频文件为准）。
  - `PlayerOverlay` 用 trackIndex/time 维护播放；**一首播完自动下一首，整张最后一首播完自动暂停**；手动下一首/上一首循环切换并归零进度。
  - 粒子按键改为：**上一首 / ⏪15 / 播放暂停 / ⏩15 / 下一首**（`keysShape.ts` 去掉 ±60 数字，新增 `prevIcon`/`nextIcon`（竖条+双三角）；`ParticleKeys` aria-label 更新）。±15s 保持。
  - 调试属性：`.player-overlay[data-track][data-playing]`。
- **开盒放大**：`PhotoOrnaments` 中 02 号盒开盒后的放大系数 0.62 → 0.72（其他点击放大的照片仍 0.62）。
- 测试：`player-tracks-test.mjs`（下一首/上一首、自动下一首、末首播完自动暂停）、`transition-back-test.mjs`（转场+返回重置）、高帧率暗闪回归（297 帧 0 暗帧）；tsc/build 通过。
- 音频仍未接入，进度/时长仍为占位模拟。

## 2026-12-17（六）《爱你》专辑接入真实音频

- 从 `E:\Desktop\歌曲\愛你` 复制 10 首 QQ 音乐导出的 V0 MP3 到 `public/audio/02/01.mp3` … `10.mp3`，共 83.6MB。
  - 顺序按文件夹里的屏幕截图：爱你、月光、明天见、恋爱节奏、糖罐子、爱的套餐、第一次爱的人、抱着你哭、心心相印、羽毛。
  - 文件原名为 `王心凌 - <歌名> (V0).mp3`，复制时按顺序重命名为 01–10。
- `src/tree/tracks.ts`：每首增加 `src`，`duration` 按实际音频时长填写。
- `PlayerOverlay` 改成真实 HTMLAudioElement 播放（替换原来的占位计时器）：
  - `loadedmetadata` 校准真实时长，rAF 平滑同步进度；进度条、±15s、上一首/下一首全部真实操作音频；
  - 一首播完由 `ended` 自动下一首；最后一首播完停在结尾并自动暂停；切歌时若正在播放则自动续播，暂停状态保持暂停；
  - 切歌 effect 里 `play().catch` 忽略 `AbortError`，避免 React StrictMode 初次双 effect 把 playing 状态误设为 false；
  - 播放器卸载时 pause + 移除 src + load，保证返回后音频停止；
  - 自动播放：播放器界面（散开结束、聚拢开始）挂载时 `audio.play()`；实测在真实拖动松手流程、普通 Chrome（未加 autoplay 参数）下可以自动播放，若被浏览器策略拦截则按播放键即可。
  - 调试属性：`.player-overlay[data-track][data-playing]`。
- 新增测试脚本：`audio-playback-test.mjs`（允许自动播放，验证暂停、±15s、上一首/下一首、自动下一首、最后一首播完自动暂停）、`audio-autoplay-test.mjs`（真实拖动流程、不加自动播放参数）、`audio-durations-test.mjs`（读取实际曲目时长）。
- 其他专辑当前还没有音频；站点仍只有 02《爱你》可开盒。

## 2026-12-17（七）按 `E:\Desktop\歌曲` 精简到 17 张专辑，全部支持开盒

- **音频**：检查了 `public/audio`，只有 02《爱你》的 10 首 MP3；没有别的已上传音频可删。本地 `E:\Desktop\歌曲` 里的其他 V0/FLAC 文件没有动。
- **树上专辑**：按 `E:\Desktop\歌曲` 保留 17 张（顺序沿用原来树上的顺序，删掉 IMG_28079 / 28083 / 28084 / 28086 对应的 4 张，即旧索引 14/18/19/21）。
  新顺序：01 Cyndi Begin、02 爱你、03 Honey、04 闪耀 2005（新歌+节奏精选）、05 Cyndi With U、06 Magic Cyndi、07 Red Cyndi 2008 新歌+精选、08 美丽的日子、09 心电心、10 (黏黏)²、11 爱不爱、12 第10个王心凌、13 敢要敢不要、14 CYNDILOVES2SING 爱。心凌、15 My!Cyndi!、16 BITE BACK、17 Fly Cyndi。
  - `src/tree/media.ts`、`content.ts`、`treeConfig.counts.ornaments` 都改为 17。
  - `public/albums` 重新生成 17 张方形封面（来自各专辑文件夹 `IMG*.jpg`）、`case-01..17.webp`；删除旧 `case-18..21.webp` 和 `18..21.webp`。
- **全部开盒**：
  - 每张专辑生成 `tape-XX.webp`、`lidback-XX.webp`（盒子内页 = 专辑照片 + 曲目表），托盘 `tray.webp` 共用。
  - `scripts/album-data.json` 保存 17 张专辑的标题、顺序、曲目；曲目顺序按各文件夹里的屏幕截图，`My!Cyndi!` 两张截图合并；没有截图的《Red Cyndi 2008》《美麗的日子》《閃耀 2005》随意排序。
  - 生成脚本：`scripts/import-songs-covers.py`（封面）、`scripts/render-textures.mjs`（盒面/内页/磁带/托盘）、`scripts/templates/_lidback.tpl.html`（动态曲目内页）。
  - `OpenableCase` 新增 `albumIndex`，按专辑加载对应的 tape/lidback；`PhotoOrnaments` 不再只特殊处理 02：17 个盒子都能开、都能拖动盒体，开盒放大系数统一 0.72。
  - **播放器暂时只有 02《爱你》的音频**：只有 02 的磁带拖进收录机会进播放器；其他专辑的盒子可以开、磁带可以拖，但拖到收录机暂时不跳转（等它们的音频接入）。
- 验证：本地 tsc/build 通过；树上 17 个挂饰正常；`?openCard=2`（Honey）与 `?openCard=14`（My!Cyndi! 21 首）开盒/内页/磁带正常；《爱你》真实音频流程 re-tested 仍能自动播放。

## 2026-12-17（八）开盒默认放大 + 捏合缩放（页面不动）

- 开盒默认放大系数从 `0.72` 调到 `0.82`（整体约大 14%）。
- 开盒后支持调整「专辑 + 磁带 + 内页」的大小：
  - 触控板捏合 / Ctrl+滚轮（Chrome、Edge）缩放；
  - 双指触摸捏合（移动端/触屏）缩放；
  - 缩放范围 `0.6`–`1.5` 倍，切换/关闭盒子后重置为 1；
  - 缩放期间阻止页面原生缩放和滚动，并临时锁住 OrbitControls（相机与树的自动旋转暂停），最后一次滚轮后约 300ms 恢复；
  - 只在树页、且已有专辑开盒时生效；照片墙页不会被劫持。
- 代码：`PhotoOrnaments` 新增 `openScaleRef` 与 wheel/touch 捏合监听，捏合倍率乘进开盒缩放；`WinterTree` / `PhotoOrnaments` 增加 `active` 传递。
- 验证：`scripts/pinch-test.mjs` 中 Ctrl+wheel 3 次全部 `defaultPrevented`，页面 `visualViewport.scale` 和滚动位置保持不变，专辑明显放大；`audio-autoplay-test.mjs` 仍正常；tsc/build 通过。

## 2026-12-17（九）磁带封面按人脸重裁；修复“只有上半部分能开盒”

- 磁带封面重新裁剪为人脸优先：
  - 06 Magic Cyndi、07 Red Cyndi 2008、08 美丽的日子、09 心电心、11 爱不爱、12 第10个王心凌、13 敢要敢不要、16 BITE BACK 重新定位，保证眼睛/脸进入画面；
  - 06、12、16 原封面人物较小，做了适度放大；
  - 01–05、10、14、15、17 原来看得到眼睛，裁剪基本保持；全部 17 张均重新渲染。
  - 数据与脚本：`scripts/tape-crops.json`（每张 `[x, y, width]` 归一化裁剪）、`scripts/generate-tape-art.py`（生成 `public/albums/tapeart-NN.webp`）、`scripts/render-tapes.mjs`（重新渲染 `tape-NN.webp`）；`_tape.html` 改为使用 `tapeart-NN.webp`。
- 修复点击 bug：`OpenableCase` 里的小磁带在闭合时虽 `visible=false`，但仍会参与 R3F 射线检测；它的 `onPointerDown` / `onClick` 之前会无条件 `stopPropagation()`，挡住盒子中下部的点击，导致“只有点上半部分能开盒”。
  - 现在只有盒子打开时才拦截小磁带的 pointerdown / click，隐藏磁带的点击会冒泡到盒组；点击盒子有效区域都能开盒。
- 验证：`tsc`、`npm run build` 通过；用临时调试属性对比修复前/后，修复前部分中心点无法选中，修复后可以；调试代码测试后已移除。
- 预览图（不随仓库提交）：聊天里发送的 `tapes-compare.png` / `tapes-new.png`。

## 2026-12-18（十）播放器增加实物风格音量推子

- `PlayerOverlay` 新增音量状态（默认 100%），实时写入 `audio.volume`；切歌保持当前音量，离开播放器时音频照常释放。
- 新增 `src/tree/VolumeFader.tsx`：DJ 台风格竖向推子
  - 深色金属面板、四颗螺丝、`VOL` 标签 + 琥珀 LED、左右刻度、竖向凹槽、黑色推子帽（白色中线）、琥珀进度条和数值读数；
  - 支持鼠标/触控按住拖动、点击轨道定位；支持键盘 ↑/↓、←/→、PageUp/PageDown、Home/End；
  - 带 `role="slider"`、`aria-valuenow`、`aria-valuetext`，获得焦点时显示描边。
- 布局：
  - 桌面：推子固定在唱机右侧，和唱机垂直居中对齐；
  - 竖屏窄屏（宽高比 ≤ 1 且宽 ≤ 1100px）：自动移到唱机下方，避免遮挡唱机；
  - 播放器 ready 前推子不可见/不可操作（`disabled` + 父容器 `pointer-events: none`）。
- 新增测试脚本：`volume-test.mjs`（拖动/点击/键盘验证 audio.volume 与 aria 数值）、`volume-responsive-check.mjs`（390×844、1024×768、667×375 三种尺寸无重叠）、`player-layout-check.mjs`（推子与唱机中心对齐检查）。
- 验证：tsc/build 通过；拖动到 25% 高度时 audio.volume=0.75；拖到底部约 0；Home/End/ArrowUp/PageDown 行为正确；手机竖屏推子在唱机下方，不重叠。

## 2026-12-18（十一）音量推子改为粒子风格，并移到 5 个按键旁边

- 撤销上一版右侧金属实物推子（`VolumeFader.tsx`、相关硬件 CSS 和旧测试已移除）。
- 新增粒子音量推子：
  - `src/tree/boombox/faderShape.ts`：DJ 竖向推子造型——外壳轮廓、四角螺丝、11 组刻度、滑槽、琥珀色音量填充、发光推子帽和尘粒；
  - `src/tree/boombox/ParticleFader.tsx`：沿用 5 个粒子按键的 `lighter` 叠发光点阵渲染、慢速闪烁和悬停/拖动增亮；
  - 透明交互层支持鼠标/触控拖动、点击轨道定位和键盘 ↑/↓/←/→、PageUp/PageDown、Home/End；带 role="slider" 与 aria 数值。
- 布局：和 5 个粒子按键放进同一个 `.player-button-row`，在按键右边并排；桌面推子 82×164，窄屏自适应，矮横屏 46×92 防止溢出；`ready` 之前不可操作。
- `PlayerOverlay` 保留音量状态并实时设置 `audio.volume`；默认 100%，切歌保持不变。
- 验证：`particle-fader-test.mjs`（布局、点击 25% → 0.75、拖到底、End/PageDown/Home）、`particle-fader-responsive.mjs`（390×844、1024×768、667×375 无溢出）、tsc/build、完整拖动进播放器+音频自动播放流程均通过。

## 2026-12-18（十二）播放进度条改为粒子风格

- 新增 `src/tree/boombox/ParticleProgress.tsx`：
  - 横向粒子轨道（银蓝粒子）、琥珀色已播放段、轨道周围细尘粒子、慢速闪烁；
  - 白色竖向发光粒子拖拽头 + 琥珀侧光，随播放进度平滑移动；
  - 和粒子推子、5 个粒子按键共用同一套点阵发光语言。
- `PlayerOverlay` 进度条改为 `<ParticleProgress progress={…} />` + 透明原生 `<input type="range">` 交互层，保留点击/拖动、键盘焦点和 `aria-valuetext`（时间 / 总时长）；去掉了原金属滑块的 CSS。
- CSS：`.player-progress-surface` 24px 高、输入层透明铺满；焦点只在键盘 `:focus-visible` 时显示虚线；为适配进度条增加的 6px 高度，矮横屏推子进一步压到 43×86。
- 验证：`particle-progress-test.mjs` 中点击 25% → 约 25% 时长，拖到 75% → 约 75% 时长；桌面/1024×768/667×375/手机 390×844 布局均无溢出；tsc/build、从树上拖磁带进入播放器与自动播放流程均通过。

## 2026-12-18（十三）移除《爱你》音频；接入前五张 V5 专辑

- **删除**：`public/audio/02/` 下旧的《爱你》10 首 V0 MP3（83.6MB）已删除，`LOVE_ALBUM_TRACKS` 及 02 的播放映射也移除。
- **新增前五张 V5 专辑**（按 E:\Desktop\歌曲 截图文件夹列表顶部五张）：
  - 01 Cyndi Begin：`public/audio/01/01..10.mp3`
  - 05 Cyndi With U：`public/audio/05/01..10.mp3`
  - 10 (黏黏)²：`public/audio/10/01..10.mp3`
  - 14 CYNDILOVES2SING 爱。心凌：`public/audio/14/01..10.mp3`
  - 16 BITE BACK：`public/audio/16/01..10.mp3`
  - 共 50 首，合计约 204.5MB；曲目顺序按各专辑文件夹的“屏幕截图”，IMG 开头仍为专辑封面。
  - 源文件是 `(V0) (V5).mp3` 形式的 V5 转码；镜像后统一重命名为 01..10.mp3。
- **播放器泛化**：
  - `src/tree/tracks.ts` 改为 `ALBUM_TRACKS`（键为树上 0-based 专辑索引：0/4/9/13/15），导出 `getAlbumTracks`、`getPlayableAlbumIndices`、`getAlbumCover`；每首 `duration` 是浏览器读取的音频实际时长。
  - `PlayerOverlay` 新增 `tracks` prop，曲目数量、切歌、自动下一首、末首自动暂停都按当前专辑动态计算；音量推子、粒子进度条保留。
  - `WinterTree` 的 `playerAlbum/transitionAlbum` 从封面字符串改为专辑索引；任意已接音频的专辑磁带拖进收录机都会打开对应封面的播放器；未接音频的专辑（包括已删除音频的 02《爱你》）不响应播放器转场。
  - `?player=1` 调试改为打开第一张已接音频的专辑。
- 测试：`multi-album-drop-test.mjs` 五张专辑逐一拖入播放器均 PASS，02 不进入播放器；`audio-playback-test.mjs` 验证下一首、上一首、自动下一首、最后一首播完暂停；`audio-v5-durations.mjs` 读出 50 首实际时长；tsc/build 通过。

## 2026-12-18（十四）剩余 12 张 V5 音频全部接入，17 张专辑全部可播放

- 新增剩余 12 张专辑音频：
  - 02 愛你（10）、03 Honey（10）、04 闪耀 2005（2）、06 Magic Cyndi（10）、07 Red Cyndi 2008（3）、08 美丽的日子（10）、09 心电心（10）、11 爱不爱（14）、12 第10个王心凌（10）、13 敢要敢不要（10）、15 My!Cyndi!（21）、17 Fly Cyndi（10）。
  - 站点 `public/audio` 现共 17 个目录、170 首 V5 MP3，约 681.4MB；02 的《爱你》V5 音频重新接入（此前删除的是旧的 V0）。
- `src/tree/tracks.ts` 由 `scripts/album-data.json`（曲目顺序来自屏幕截图）与 `scripts/audio-durations.json`（浏览器读出的实际时长）生成全部 17 张的 170 首曲目。
- 播放器保持按专辑索引动态播放：17 张专辑的磁带拖到收录机都会打开对应专辑；第 04 张 2 首、07 张 3 首、11 张 14 首、15 张 21 首等不同曲目数量都能正确处理。
- 验证：`multi-album-drop-test.mjs` 17/17 PASS；`audio-all-durations.mjs` 170/170 元数据有效；tsc/build 通过。

## 2026-12-18（十五）本地 demo：全屏极光 + 播放器音频联动（未提交、未上传）

- 极光背景：改为全屏，加快光斑漂移（周期约 17–26 秒、漂移幅度加大）；首页/树页/播放器共用。
- 树页斑点清理：移除 `TreePlayerField` 的 700 颗全屏环境粒子、`CosmicBackdrop` 的 3D 星空/雪花；树页激活时隐藏全局 `Starfield`。树页现在只保留树、礼物、收录机与控件。
- 播放器中心：把方形专辑封面换成 `tape-NN.webp` 磁带贴图（播放器和转场共用）。
- 专辑主色：新增 `src/lib/albumColor.ts`，加载 `/albums/NN.webp` 读取主色并提亮，播放器收录机点阵/磁带描边/光晕使用该主色。
- 音频联动：`PlayerOverlay` 接 Web Audio `AnalyserNode`（StrictMode 安全清理），实时读取 RMS/低频变化写入 `auroraPlayback`；播放时极光放大并随音频脉冲，出现专辑主色粒子与收录机光晕。
- 验证：真实拖动进播放器的用户手势流程通过，`AudioContext.state = running`，脉冲随歌曲变化；暂停后 `active=false`；tsc/build 通过。

## 2026-12-18（十六）播放器按图一重做、细粒子、VU 表与节拍进度条（本地 demo，未上传）

- 播放器从旧 boombox 改成图一风格的矩形磁带机：左上是磁带仓（窗口严格按 tape 贴图 560:354 比例），右上是双 VU 表，右下大旋钮/三个小旋钮，左下五个运输键；保留粒子发光和专辑主色染色。
- 播放器增加深色实底和裁剪，VU 表窗、磁带窗都在机身内；旧播放器边界透光/重叠问题消除。
- VU 表指针由音频分析驱动（`getAudioLevel`），树页/转场不再画旧的刻度指针。
- 移除收录机光晕脉冲和极光随音频的亮度脉冲；极光只在播放时整体扩大、增亮。极光尺寸增加 16%、漂移速度增加 35%、光粒子 96→150。
- 进度条重做为细粒子波形：上方频谱柱随音频跳动（参考图的波形样式，幅度放大），底部细粒子基线 + 圆形拖拽头；保留点击/拖动/键盘可用。
- 全局细粒子化：boombox 形状点更小更密、光晕削弱；5 个按键、推子、进度条更密更细；暂停时的图钉等光晕减弱。
- 快进按钮上的数字已删除，只保留图标；快退按钮上的 15 保留（按字面要求）。
- 响应式检查：1440/1024/667/390 宽均无溢出；tsc/build 通过；17 张专辑拖放回归全部 PASS。

## 2026-12-18（十七）播放器细节补充、JACKY 品牌、播放页极光成团

- 播放器机身增加细节：JACKY / STEREO 品牌粒子字、TAPE / VU 标签、耳机插孔、左下散热门、VU 表下指示灯；原先的占位品牌线删除。
- 播放页播放器进一步缩小（桌面机身约 800px 宽），给极光留出空间。
- 播放页极光模式：`auroraPlayback.clustered` 置为 true；光斑向中央收拢成团、透明度降低（更不透明），并放在播放器后面；仍然只在播放时整体扩大/变亮，团状程度与不透明度随 `pulse` 鼓动；离开播放器后恢复全屏极光。
- 快退与快进按钮的数字都已删除，仅留图标；原先的 7 段数字字模代码移除。
- 验证：tsc/build 通过；桌面/平板/手机/横屏布局不溢出；实际播放时 VU 指针与进度条波形由音频驱动。

## 2026-12-18（十八）增强跳动、缩小播放器、细化上色、默认音量、恢复满屏下雪

- 进度条跳动大幅增强：`pulse` 线性放大后驱动柱高与整体基线；基线在节拍上最多上跳 10px，柱高在低/高脉冲下约 15px/35px（56px 高画布）。
- 聚合云团跳动增强：`clusterBeat = pulse × 3.2`，云团尺寸+50%、不透明度再叠加 pulse、光粒子也随节拍变亮变大。
- 播放页播放器再次缩小：桌面 700px / 80vw / 86vh；手机 620px / 86vw / 54vh；桌面机身区域约 700×389。
- 播放器细节与颜色：JACKY/STEREO 粒子字、磁带计数器 000、REC 红指示灯、VU 21 刻度+弧形刻度线、L/R/VU 文字、五个运输键图标、TONE/LEVEL 标签、耳机孔与散热门、机身/旋钮/铭牌/表盘的底色填充；JACKY 改用暖金色，VU 指针固定暖白，高饱和度零件的原色保留比例从 34% 提高到 50%，机身/VU 表染色略增强。
- 修正播放器绘制：顶部提手移到机身顶边上方，不再压住 JACKY 铭牌；L/R 改为粒子文字，VU 表刻度弧与指针关系已检查；读出的几何与标签位置对齐。
- 进入播放器默认音量改为 20%（`useState(0.2)`，真实拖放后验证 `audio.volume=0.2`）。
- 圣诞树满屏下雪恢复：`CosmicBackdrop` 改成仅雪版本（3D 飘雪 1400/900 颗粒），重新挂到树场景；之前为消除“斑点”关闭的 3D 星空、全局 Starfield 和树页环境粒子仍保持关闭，不把斑点带回来。
- 验证：tsc/build 通过；进度条点击/拖动仍通过；真实拖放后默认音量为 0.2；1440/1024/667/390 布局不溢出。

## 2026-12-18（十九）纠正播放器缩小：机身和整套控件一起缩小

- 之前只缩了机身 stage，进度条、按键和音量推子仍是 580px，整体看起来变化不大；这次整个播放器一起缩。
- 桌面：机身 700→520px 宽，进度条/按键区域 580→440px，进度条高度 56→44px，推子 82→64px。
- 手机：机身 304×169，控件区 312px；横屏：机身 263×146。
- 1440/1024/667/390 布局检查无溢出；tsc/build 通过。

## 2026-12-18（二十）按钮去掉边框；控件恢复原尺寸，只缩小机身

- 五个播放按钮的粒子边框（内外 rrect 与四条装饰线）全部删除，只保留图标和微光尘埃；可点击热区不变。
- 恢复按钮、进度条、推子的原有尺寸：控件区 580px、进度条 580×56、推子 82×164、按钮行 460×78；手机/横屏的进度条 48/38 与推子 58/43 也恢复。
- 机身 stage 保持缩小后的 520×289；手机 304×169、横屏 263×146；布局仍无溢出。
- 1400/390/667 检查；tsc 与 build 通过。

## 2026-12-18（二十一）音量推子去掉边框

- 音量推子去掉外/内圆角边框和四角螺丝，只保留刻度、滑槽、琥珀填充、推子帽和顶部指示灯；尺寸与点击区域不变。
- tsc/build 通过。

## 2026-12-18（二十二）播放器机身再缩小

- 桌面机身 520→460px 宽（约 460×256），手机 304→281px 宽；按钮、进度条、推子尺寸保持不变。
- 屏幕 460 宽版本与 1440×900 布局截图检查正常；tsc/build 通过。

## 2026-12-19（二十三）加载优化（音频保持 V5，未改）

- 检查资源后发现专辑封面/树上贴图本身已经是小体积 WebP（封面 420px，树上 case 约 300×386，tape 560×354，photos 已不参与首屏发送），不需要再压成更低分辨率；本次优化的是加载时序。
- 播放器 `<audio>` 从 `preload="auto"` 改为 `preload="metadata"`：打开播放器不再预载整首歌，点击播放后再取流。
- 首页挂载 2 秒后（且尚未进入树页时）空闲预取 WinterTree 代码块和 17 张 case 封面（crossOrigin 与 TextureLoader 对齐，便于缓存复用）；翻到树页时不用从零下载。
- 树页封面改为逐张显示：不再等 17 张 Promise.all 全部完成才出现；每张加载完立即替换占位。
- 专辑盒打开时才加载磁带/内衬/托盘贴图（tray、tape、lidback）；初次进入树页不再请求 34 张隐藏贴图。
- 链接小图标改为 loading="lazy" decoding="async"。
- 验证：17 张专辑拖放回归全部 PASS；`preload` 属性为 metadata；初次树页资源统计中 tape/lidback/tray 请求数为 0；tsc/build 通过。

## 2026-12-19（二十四）播放器加喇叭/推子/按钮；首页换 60 张图；撤回树上逐张预览

- 播放器：左下新增两只带同心圆和放射网罩的小监听喇叭；中下新增三路竖向装饰推子与 EQ 标签；VU 表下方小开关从 2 个增至 4 个；保留原有按钮/推子/进度条尺寸与无边框样式。
- 撤回了树页封面「逐张出现」的缩略图预览效果，恢复为原来的整批加载后一起出现（App 预取与隐藏贴图延后加载保留）。
- 首页照片：从 E:\Desktop\60 导入 60 张新图（居中裁 3:4，240×312 WebP），删除旧 80 张；sprite 改为 10×6（2000×1560），`content.ts` 与 `PhotoStream` 数量同步为 60。
- 同步更新 import-photos.py / gen-sprite.py / gen-photos.py 的数量与路径。
- 验证：tsc/build 通过；首页、树页和播放器截图检查通过。

## 2026-12-19（二十五）专辑内部贴图改回预加载；整张专辑未就绪不在树上显示

- 上一轮只撤回了封面逐张显示，OpenableCase 内部贴图仍是打开时才加载，所以打开瞬间内部会黑。
- 现在 tray / tape / lidback 贴图在专辑盒挂载时就全部加载（恢复预加载）；打开前内部已就绪。
- 树上的 17 张专辑增加整体门禁：必须 17 张封面 + 全部内部贴图（tape/lidback/tray）都加载完成，整个专辑装饰组才会显示，避免打开黑屏/半成品。
- 首页空闲预取也补充了 tape/lidback/tray，让树页仍能较快完成门禁。
- 验证：树页 8.5s 截图全部封面正常显示；`?openCard=0` 打开内部截图无黑块；资源统计 case/tape/lidback 各 17、tray 1；tsc/build 通过。

## 2026-12-19（二十六）小怪物矢量图；录音加载界面；入口换成蓝色小怪物

- 新增 `src/components/Monsters.tsx`：五个小怪物分别绘制为独立矢量组件（黄冠、珊瑚星球、蓝鲸、粉糖、蓝心），统一白边贴纸滤镜。
- 首页右下角“下一个”圆形箭头按钮替换成中间的蓝色小怪物；保留“查看圣诞树”无障碍标签和轻微上下浮动。
- 加载界面：`星河正在生成中` → `CYNDI正在录音`，下方一排五个小怪物，按从左到右依次跳动的循环动画显示，尺寸与文字接近。
- 树页加载门禁落到 React.lazy 上：3D 代码和 17 张 case 封面 + 17 张 tape + 17 张 lidback + tray 全部加载解码完成后才挂载圣诞树；期间显示录音加载界面。
- 验证：模拟延迟 /albums/ 请求时加载界面保持显示；加载完树页正常出现；tsc/build 通过。

## 2026-12-19（二十七）换用提供的五张小怪物图

- 用提供的五张图重新抠成透明贴纸 WebP（256×256）：自动去掉白底、底部水印和巨大圆形参考环，保留/重建白色贴纸边。
- 输出到 `public/monsters/{crown,planet,whale,candy,heart}.webp`。
- 删除手绘 SVG 版 `src/components/Monsters.tsx`；加载页五个图标和首页右下角蓝鲸按钮全部改用新贴纸。
- tsc/build 通过；首页、加载页截图检查通过。

## 2026-12-19（二十八）站点迁移到 E 盘

- 站点仓库从 `E:\DeepSeekHarness\site` 完整迁移到 `E:\DeepSeekHarness\site`。
- C 盘工作目录中的网站截图、帧序列、临时脚本和图片处理中间文件（约 639MB）迁移到 `E:\DeepSeekHarness\site-artifacts\workspace`。
- E 盘原有的 `case-png`、`cassette-demo`、`ref-tree`、`screenshots` 归档到 `E:\DeepSeekHarness\site-artifacts\legacy`。
- C 盘旧站点目录和 `node_modules` junction 已删除；依赖继续使用 `E:\DeepSeekHarness\site\node_modules`。
- HANDOFF 与 3 个脚本中的本地路径已更新为 E 盘。

## 2026-12-19（二十九）V7 音频第一轮：删除旧上传，接入前五张新音频

- 删除 `public/audio` 下原有 17 张专辑、170 首 V5 MP3（约 681.4MB）。
- 按 `E:\Desktop\歌曲` 文件夹顶部五张（与上一轮“前五张”相同）接入 V7 音频，共 50 首、约 157MB：
  - `01 Cyndi Begin` → `public/audio/01/01..10.mp3`
  - `05 Cyndi With U` → `public/audio/05/01..10.mp3`
  - `10 (黏黏)²` → `public/audio/10/01..10.mp3`
  - `14 CYNDILOVES2SING 爱。心凌` → `public/audio/14/01..10.mp3`
  - `16 BITE BACK` → `public/audio/16/01..10.mp3`
- 曲目顺序沿用 `scripts/album-data.json`；音频文件名统一为 `01..10.mp3`。`scripts/audio-durations.json` 由浏览器重新读取。
- `src/tree/tracks.ts` 现在只保留这五张的 50 首曲目；其余 12 张专辑仍可开盒，但磁带不会进入播放器，等后续上传。
- 源目录中 `Red Cyndi 2008新歌+精選`、`美麗的日子`、`閃耀 2005（新歌+節奏精選）` 三张未重制；其余源专辑已经是 V7，本次按用户要求只上传前五张。
- 以下载源仍为 `E:\Desktop\歌曲`；脚本里剩余硬编码的 C 盘工作路径也一并改为 E 盘路径。

## 2026-12-19（三十）补齐剩余 12 张专辑音频：17 张全部可播放

- 按 `E:\Desktop\歌曲` 补齐剩余 12 张：`02 爱你`、`03 Honey`、`04 闪耀 2005`、`06 Magic Cyndi`、`07 Red Cyndi`、`08 美丽的日子`、`09 心电心`、`11 爱不爱`、`12 第10个王心凌`、`13 敢要敢不要`、`15 My!Cyndi!`、`17 Fly Cyndi`。
- 其中 `04 闪耀 2005`、`07 Red Cyndi 2008`、`08 美麗的日子` 使用未重制的 V5；其余 14 张使用新的 V7。
- 站点 `public/audio` 现在共 17 个专辑目录、170 首音频、约 536.8MB；`scripts/audio-durations.json` 与 `src/tree/tracks.ts` 已重新生成。
- 验证：`node scripts/audio-all-durations.mjs` 读取 170 首时长为 0 失败；`node scripts/multi-album-drop-test.mjs` 17 张全部拖入播放器并开始播放（FAILURES 0）；tsc/build 通过。

## 2026-12-19（三十一）播放器歌名切换栏；曲目与专辑名转繁体

- 新增 `src/tree/TrackSwitcher.tsx`：播放器按键下方、推子左侧新增两行纯文字界面（无边框/底板）：
  - 第一行专辑名；第二行三首歌名横向切换栏。
  - 中间当前/浏览目标字号大一号；当前播放歌曲暖金色高亮，颜色与进度条一致。
  - 横向拖动只改变浏览位置，松手吸附，**不自动切歌**；点击歌名才播放并居中。拖动阈值避免误触。
  - 播放/暂停、上一首/下一首、自动下一首时高亮同步；第一首/最后一首两侧留空；桌面端长歌名自动换两行。
- `PlayerOverlay` 新增 `albumTitle` 和大厅浏览状态 `browseIndex`；`WinterTree` 从 `getAlbumTitle` 传入当前专辑名。
- 专辑名、170 首歌名全部转换为繁体（OpenCC，标准繁体用字），并重新生成 17 张盒内页 `lidback-XX.webp` 曲目表；专辑封面原图不动。
- 校验显示名中不含 `-王心凌`、`(V7)/(V5)/(V0)` 等前后缀。
- 验证：拖动后音频 `src` 不变、点击后切歌播放；桌面/手机竖屏/手机横屏/超长歌名布局通过；tsc/build 通过。

## 2026-12-19（三十二）修复加载界面只显示一只小怪兽

- 原因：首页入口只加载了 `whale.webp`，其余四只在 `TreeLoading` 挂载时才请求；网络慢或截图较早时，只有已缓存的蓝鲸可见。
- 修复：`MONSTER_URLS` 改为内联的 96px WebP data URI，五个加载图标随主包立即可用；`MONSTER_WHALE_URL` 仍使用完整尺寸 `/monsters/whale.webp` 供首页入口使用。
- 加载动画调整为更明显的从左到右依次高亮，2 秒循环，缩短活跃窗口避免多只同时高亮。
- 验证：彻底拦截 `/monsters/` 请求并延迟 `/albums/` 时，等待界面 5 个图标全部加载并显示；tsc/build 通过。

## 2026-12-19（三十三）首页换图、jacky 微博翻转、整体特效降档

- 首页照片：`E:\Desktop\网页\60` 中 `006bPuzAgy1ik65xss40mj30k80qomzz.jpg` 替换原“王心凌、4🥚、郑秀妍粉嫩舞台造型🌸…”图片；按旧排序该图位次为第 58 张，只重做 `public/photos/058.webp`，未改变其余照片顺序；重新生成 `public/sprite.webp`。新增 `scripts/photo-order.json` 固定 60 张顺序，`scripts/import-photos.py` 改为读取新目录和顺序清单；雪碧图 URL 增加 `?v=20261219-02` 防缓存。
- 首页“jacky 微博”：从超链接改为按钮，点击做 3D 翻面，正面“jacky 微博”，背面“维护中😎”，再次点击翻回；保留原 chip 造型。
- 特效降档：
  - 圣诞树高画质：树叶 82000→74000，雪 1400→1200，DPR 上限 2→1.75；Bloom 强度 0.82→0.66、阈值 0.76→0.79、半径 0.58→0.52，曝光 1.02→0.96。
  - 手机 smooth：树叶 48000→32000，雪 900→650，DPR 上限 2→1.35；Bloom 强度 0.5、半径 0.45，曝光 0.92。
  - 转场粒子：桌面端保留约 3/4 的点，手机端保留 1/2；全屏 2D 粒子 DPR 上限桌面 1.75 / 手机 1.3。
  - 其余 2D 粒子（收录机、进度条、按键、推子、树底场、星空）同样使用新的 DPR 上限；极光粒子 150→桌面 120 / 手机 90；星空 DPR 同步降低。
- 验证：tsc/build 通过；首页翻转、雪碧图第 58 格、优化后树页截图、播放器音频回归测试均已检查。

## 2026-12-19（三十四）圣诞树形成过程 1.2 倍速

- `TREE_CONFIG.intro.timeScale = 1.2`；`CameraDirector` 在 INTRO 阶段及后续 intro 尾部都按 1.2 倍推进 `introTimeRef`。
- 圣诞树、镜头、星体、挂饰等所有由 `introTimeRef` 驱动的形成阶段同步加速；实际总时长从 14.2 秒缩短到约 11.8 秒。
- tsc/build 通过。

## 2026-12-20（三十五）修复播放器大声时跳动饱和

- 旧实现 `targetPulse = min(1, rms * 4.5 + bassDelta * 3.0)` 会在大音量/副歌时长期顶到 1；VU 指针又 `pulse * 1.9`，进度条 `pulse * 4.4`，导致跳动停在最大值。
- `PlayerOverlay` 改为 dB 响度映射（约 -48~-6 dB 到 0~1）加正向频谱通量 onset，`targetPulse = min(1, level * 0.72 + onset * 0.48)`；dt 平滑，attack 22/s、release 5.5/s；FFT 仍 256，不增加粒子/渲染层。
- `ParticleBoombox` VU 指针直接使用 pulse（去掉 *1.9）；`ParticleProgress` beat `pulse*1.15`、env `pulse*1.6`。极光背景随后在（三十六）改为独立节拍包络。
- 音频链改为 `source → analyser → GainNode → destination`，`audio.volume = 1`，音量状态通过 post-analyser gain 设置（默认 0.2），开大音量不再改变分析器读数。
- 验证：真实歌曲不同时段采样 pulse 平均约 0.46–0.64、峰值约 0.56–0.71，target 满值帧约 0.7%；音量推子 End/Home 可把 gain 从 0.2 调到 1/0；播放器音频回归通过；tsc/build 通过。

## 2026-12-20（三十六）背景光斑改用独立节拍包络

- 发现上一轮把极光光斑从 `pulse*3.2` 降到 `pulse*1.3` 且 pulse 变成含响度的组合后，光斑在副歌段的鼓动偏弱。
- `PlayerOverlay` 新增独立 `beatEnvelope`：`beatTarget = min(1, onset * 1.25)`，attack 90/s、release 4.2/s，写入 `auroraPlayback.pulse`（VU/进度条的 `pulseRef` 不变）。
- `AuroraBackdrop` 内部跟随从 dt*8 调到 dt*16，`clusterBeat = min(1, pulse * 1.35)`；光斑缩放和亮度随鼓点起伏，而不是跟整体响度一起长期顶格。
- 验证《當你》5/95/190 秒段：beatEnvelope 峰值 0.739–0.777，Aurora 的 clusterBeat 峰值 0.70–0.74；tsc/build 通过。

## 2026-12-20（三十七）播放器音频预热与缓冲提示

- 新增 `src/tree/audioWarmup.ts`：共享单个隐藏 `<audio>` 元素（挂载到 body，`preload=auto`）和共享 `AudioContext → Analyser → Gain`；`ensurePlaybackEngine()` 用 window 上的 `__cyndiPlaybackEngine` 防 Vite HMR 重复创建。
- `WinterTree` 在选中专辑盒（`selectedCardIndex`）或开始拖磁带（`onTapeDragMove`）时调用 `warmPlaybackAudio(albumIndex)`：创建/恢复 AudioContext，预加载该专辑第一首（只一首，一个 Audio 元素）。
- `PlayerOverlay` 改用同一个 engine：移除 JSX `<audio>` 和 `createMediaElementSource`/`AudioContext` 创建逻辑；切歌时 src 已相同则不再 load，离开播放器只暂停并归零、不清 src，下一次打开可复用缓冲。
- 保留音量推子的 post-analyser GainNode（audio.volume=1）。
- 新增 `audioLoading` 状态：监听 loadstart/canplay/waiting/stalled/playing；在时间行中间显示「音频载入中…」（`role=status`）；loading 时按现有 `play()` 自动等数据开始。CSS 新增 `.player-buffering` 闪烁提示。
- 验证：`?openCard=1`（滚动到树后）未打开播放器就已加载 `/audio/02/01.mp3`，readyState=4，网络请求 1 次；`?skipIntro=1&player=1` 只 1 个 AudioContext、1 次 `/audio/01/01.mp3` 请求并正常播放；waiting 时提示出现、playing 后消失；音频回归测试通过；tsc/build 通过。
