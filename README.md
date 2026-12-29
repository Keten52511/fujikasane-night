# 藤袭山之夜

私人、非商用的同人横版动作小游戏，纯静态网页版（版本 2.0.0）。

最终选拔之夜，藤袭山紫藤花开。灶门炭治郎独自面对多臂手鬼——
用水之呼吸壹之型·水面斩击与贰之型·水车，在紫藤花下斩断它的脖子。
含开场对话一局约 5–8 分钟。

**素材声明**：画面为 AI 重绘、音效为程序合成（WebAudio）、技能喊招为 AI 配音；
不含原作动画画面、原声音乐或声优声音。仅供私人学习交流，非商用。

## 技术栈

- **React 19 + TypeScript**（`strict` 全开）：只负责菜单/HUD/触控按钮等外壳 UI
- **Canvas 2D**：战斗画面、逐帧动画、特效全部在 Canvas 里绘制
- **Tailwind CSS 4**（经 `bun-plugin-tailwind` 在构建时处理）
- **Bun**（≥1.2）：包管理 + 打包（`Bun.build`，见 `build.mjs`）+ 本地预览服务
- 无后端、无外部请求、无第三方统计；战绩只存浏览器 `localStorage`

## 目录结构

```
.
├── index.html            # 部署入口页（引用 ./assets/app.js 与 app.css，相对路径）
├── assets/               # 构建产物（带 hash 的图片/视频 + app.js/app.css）
│                         #   GitHub Pages 直接服务这一层，必须提交进仓库，不要 ignore
├── src/                  # 源码
│   ├── main.tsx          # React 入口
│   ├── App.tsx           # 菜单、HUD、触控按钮、暂停/胜负结算、战绩存取
│   ├── theme.css         # Tailwind 入口与全局样式
│   ├── globals.d.ts      # 图片/视频等资产模块的类型声明
│   ├── game/
│   │   ├── engine.ts     # 游戏引擎：状态机、输入、物理、AI、伤害与冷却结算
│   │   ├── draw.ts       # Canvas 绘制：背景、角色逐帧动画、特效、血条
│   │   └── audio.ts      # WebAudio 程序合成音效
│   └── assets/           # 源素材：角色逐帧图、背景、特效图（.webp）
│                         #   与技能演出动画（skill1/2-cinematic.mp4）
├── build.mjs             # 构建脚本：清空并重建根目录 assets/
├── serve.mjs             # 本地静态预览服务器（零依赖，Bun 内置）
├── package.json          # scripts：dev / preview / build / typecheck
├── tsconfig.json         # TypeScript 配置（strict）
├── bun.lock              # 依赖锁文件
└── docs/
    ├── 2.0-round1/       # 2.0 第一轮审计、美术标准与视觉锚点图（见下）
    └── backup-2026-12-29-stageA/  # 阶段 A 上线版完整备份（回滚源，见 ROLLBACK.md）
```

## 本地运行

前置：装好 [Bun](https://bun.sh)（≥1.2）。不要直接双击 `index.html`，
浏览器会拦截本地模块脚本，必须走静态服务器。

```bash
bun install        # 装依赖（只需首次或依赖变更时）
bun run dev        # 重新构建 assets/ 后启动预览 → http://localhost:8000/
```

- 只预览已有构建产物、不重新构建：`bun run preview`
- 换端口：`PORT=3000 bun run preview`
- 改完 `src/` 后重新打包：`bun run build`（产物覆盖根目录 `assets/`）
- 类型检查：`bun run typecheck`

## 部署（GitHub Pages）

- 仓库 Settings → Pages → Source 选 **Deploy from a branch**，
  分支 `main`、目录 `/ (root)`。
- 部署包就是根目录的 `index.html` + `assets/`；所有资产走相对路径
  （`./assets/…`），放在子路径下（如 `/fujikasane-night/`）也能打开。
- 更新流程：改 `src/` → `bun run build` → 连同 `assets/` 一起提交推送，
  Pages 自动更新。**只推源码不推 `assets/`，线上不会变。**

## 操作方式

| 动作 | 键盘 | 触控 |
| --- | --- | --- |
| 移动 | A/D 或 ←/→ | 左下 ◀ ▶ |
| 跳跃 | 空格 / W / ↑ | 右下「跳」 |
| 普攻（三连段） | J（或 Z） | 右下「攻」 |
| 闪避（无敌帧） | K（或 X）/ Shift | 右下「闪」 |
| 壹之型·水面斩击 | U（或 C） | 右下「壹」 |
| 贰之型·水车 | I（或 V） | 右下「贰」 |
| 暂停 | Esc / P | 右上 ❚❚ |

- 手机横屏体验更佳。
- 放技能会全屏播放带喊招的动画演出，伤害在爆发点结算；
  点击任意处或按键可跳过，右上角「特写」开关可关闭演出、改为立即释放。
- 技能按钮带冷却秒数；冷却中点按会抖动提示，提前点按会被预输入记住，
  冷却一好立即释放。
- 诀窍：跳起来砍中手鬼脖子是弱点暴击；红色光圈是落点预警，闪避或跳开；
  6 秒不受击会靠全集中呼吸缓慢回血。手鬼半血狂怒后出招更快。
- 战绩（挑战次数、通关次数、最快通关）保存在浏览器 `localStorage`，
  不上传任何服务器；菜单里可以清空。

## 回滚

阶段 A 上线版的完整快照在 `docs/backup-2026-12-29-stageA/`
（含 `index.html`、`assets/`、`src/`、`package.json`、`README.md`）。
新版出问题时，把备份覆盖回根目录即可恢复线上版，步骤见
[`docs/backup-2026-12-29-stageA/ROLLBACK.md`](docs/backup-2026-12-29-stageA/ROLLBACK.md)。

## 素材与视觉锚点

- 源素材在 `src/assets/`：炭治郎逐帧（待机/跑步/跳跃/普攻三段/闪避/受伤/胜负）、
  手鬼逐帧（摆臂/爬行/抓取/横扫/砸地/受击/狂怒/消散）、紫藤花背景、
  水特效、技能特写图与两段技能演出动画。构建时由 Bun 打 hash 后输出到根 `assets/`，
  未被代码引用的源图不会进入产物。
- 2.0 视觉锚点（后续重绘/加帧的对照标准）在 `docs/2.0-round1/`：
  - 炭治郎设定图：`tanjiro-model-sheet.webp`（绿黑市松纹羽织定版）
  - 手鬼设定图：`hand-demon-model-sheet-v2.webp`
  - 场景概念图：`fujikasane-concept-v2.webp`（紫藤花海小径）
  - 审计与美术标准：`第一轮-审计与美术标准.md`；`anim-src/` 为生成原图与过程稿。
- 全部画面为 AI 重绘，不使用原作截图；喊招为 AI 同类型少年嗓配音，
  不克隆、不剪辑原声优声音。
