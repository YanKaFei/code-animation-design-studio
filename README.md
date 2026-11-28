<div align="center">
  <img src="assets/banner.svg" alt="代码动画设计工作室" width="100%">
</div>

<h1 align="center">代码动画设计工坊</h1>

<p align="center" data-ecosystem-nav="1"><sub><b>视觉生态矩阵</b> · <a href="https://github.com/YanKaFei/Costume-Director-Vault-Starter">Costume</a> · <a href="https://github.com/YanKaFei/art-aesthetic-vault-2.0">Art</a> · <a href="https://github.com/YanKaFei/ascii-cinema-engine">ASCII Cinema</a> · <a href="https://github.com/YanKaFei/ascii-h3-director">ASCII H3</a> · <a href="https://github.com/YanKaFei/2d-limited-mv-studio">2D MV</a> · <a href="https://github.com/YanKaFei/virtual-heroine-atlas">Virtual Heroine</a> · <a href="https://github.com/YanKaFei/code-animation-design-studio">Code Animation</a> · <a href="https://github.com/YanKaFei/kitten-punch-screenwriting">Kitten Punch</a></sub></p>

<p align="center">
  <b>中文</b> ·
  <a href="README.en.md">English</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="https://github.com/YanKaFei/code-animation-design-studio/releases/tag/v3.0.0-alpha.7"><img src="https://img.shields.io/badge/version-3.0.0--alpha.7-22ee88?style=flat-square" alt="version"></a>
  <img src="https://img.shields.io/badge/license-MIT-4169eb?style=flat-square" alt="license">
  <img src="https://img.shields.io/badge/platform-macOS%20arm64-lightgrey?style=flat-square" alt="platform">
  <img src="https://img.shields.io/badge/node-%E2%89%A522-339933?style=flat-square" alt="node">
  <img src="https://img.shields.io/badge/Remotion-4.0.532-0b84f3?style=flat-square" alt="remotion">
  <img src="https://img.shields.io/badge/status-internal%20alpha-orange?style=flat-square" alt="status">
</p>

<h3 align="center">把一句创意，变成确定性、可审片、可回滚的代码动画。</h3>

<p align="center">
  面向 Agent 的代码动画工作台：<b>Codex 插件</b>，同时支持 <b>DeepSeek Harness</b> 直接调用。<br>
  <code>MotionIR → Remotion → MP4</code>，逐帧审片证据，以及一道"没人看过就不许交付"的最终闸门。
</p>

## 四条片子，先看运动

<p align="center"><sub>全部由本工具链渲染 · 每条 2–3 秒 · 自动循环</sub></p>

<p align="center"><img src="assets/media/loops/01-assemble.webp" alt="逐字拼装" width="100%"></p>
<p align="center"><sub><b>01 · 逐字拼装</b>　乱码逐字解析，拼出开场短词</sub></p>

<p align="center"><img src="assets/media/loops/02-type.webp" alt="字形挤压回弹" width="100%"></p>
<p align="center"><sub><b>02 · 字形回弹</b>　主视觉字形压缩、过冲，然后落定</sub></p>

<p align="center"><img src="assets/media/loops/03-portal.webp" alt="符号场与传送门" width="100%"></p>
<p align="center"><sub><b>03 · 符号场与传送门</b>　字符场接管画面，星形变形成箭头</sub></p>

<p align="center"><img src="assets/media/loops/04-land.webp" alt="词场成字" width="100%"></p>
<p align="center"><sub><b>04 · 词场成字</b>　密集字符收束成品牌名，画面落定</sub></p>

<p align="center"><sub>完整 12 秒成片 → <a href="assets/media/demo.mp4">demo.mp4</a> · 1920×462 / 30 fps / 3 MB</sub></p>

---

## 这不是又一个"提示词生成视频"

这里没有模型、没有上传、没有排队、没有黑盒。**影片就是代码**——一份 `film.json`、一条 MotionIR 轨道、一个可读、可 diff、可倒带、可重渲的 Remotion 工程。Agent 负责写片，CLI 负责证明它真的被渲染、每一帧都稳定，并且在没人真正看片之前拒绝宣布完成。

| | |
|---|---|
| **48** 个 CLI 命令 | 规划、校验、编译、渲染、审片、证据绑定 |
| **8** 个 Agent Skill | 主入口 + 镜头、字体、配乐、字幕、动态 UI…… |
| **4** 个正式集成能力 | 结构化信息场、载体接管、材料字体、2.5D 空间舞台 |
| **5** 个离线参考库 | 1,674 个哈希固化的文件、49 种转场、8 种片段语法 |

## 它凭什么不一样

- **确定性是构造出来的，不是口号。** 项目源码会被扫描 `Math.random`、`Date.now`、`performance.now`、`requestAnimationFrame` 与 CSS 动画；每一帧都只是 `frame` 的纯函数。`review` 会在其它 seek 之后重渲采样帧——本次实测 4 个重复探针全部字节一致。
- **用证据说话，不用形容词。** `qa-evidence` 把视频、计划、源码和每一个抽取帧/短片用 SHA-256 绑在一起。改动一个字节，旧的审片记录立刻失效。
- **交付的是可编辑工程，不是导出物。** 你会拿到 `film.json`、`MotionIR.json`、TSX 组件和锁文件，而不是一个再也改不动的成片。
- **Agent 干活，人拍板。** Skill 与 CLI 为 Codex / DeepSeek Harness 设计；创意方案由 Agent 写，最终交付决定权在人。
- **纯本地。** 没有 MCP 服务、没有远程账户、没有埋点、没有生成视频 API。Chrome 和 ffmpeg 都跑在你自己机器上。

## 里面有什么

- **MotionIR v1** — 全局帧、实体、事件、属性轨道与共享元素，编译进既有 Remotion 渲染器，不另造一套时间轴。
- **StructuredInformationField** — 背景文字主动为标题或歌词让出阅读空间（`MAKE_ROOM_FOR_ANCHOR`）。
- **VisualCarrierTakeover** — 两段式载体交接，同一个视觉载体存活过剪辑点。
- **TypographyMaterialField** — 宏观文字分解为持续的材料场，再重新聚合。
- **SpatialStage（有限 2.5D）** — 带深度投影、区域绑定与表面附着的平面舞台，不是通用 3D 引擎。
- **音乐 / 歌词时间轴（部分完成）** — librosa 分析、规范帧、`MusicEventRef → MotionIR` 绑定；自动演唱对齐**尚未验证**。
- **参考效果库** — 5 个 MIT 参考包、49 种 Canvas 转场、8 种片段语法、Lemo CRT，支持离线检索与导出。

## 工作流

<p align="center">
  <img src="assets/pipeline-v2.svg" alt="Creative pipeline: brief → plan → route → MotionIR → Remotion → review gate" width="100%">
</p>

1. **Brief** — `creative-start` 记录创意哈希。
2. **建构计划** — Agent 写"什么可见地发生了变化"，而不是一张风格卡。
3. **路由** — `creative-route` 把机制映射到已集成能力，缺什么就明确返回能力缺口。
4. **编译** — FAST 编译 DirectorPlan；CUSTOM / HYBRID 生成隔离工程，由 Agent 编写项目模块。
5. **渲染** — MotionIR 驱动 Remotion，逐帧确定性求值。
6. **审片** — 每个事件起点、峰值、峰后、落定都取帧，再做重复 seek；人按原速看片。
7. **交付** — 只有在当前源码、完整审片记录齐备后，`render --final` 才放行；证据始终绑定到那份字节。

## 快速开始

**环境要求：** macOS arm64 · Node ≥ 22 · Google Chrome · `PATH` 中有 `ffmpeg` 与 `ffprobe`。

```bash
# ffmpeg + ffprobe（仓库有意不打包 47 MB 的 GPL 二进制）
brew install ffmpeg

git clone https://github.com/YanKaFei/code-animation-design-studio.git
cd code-animation-design-studio/plugin
npm ci --omit=dev --ignore-scripts
node scripts/framecode.mjs doctor

# 生成原创的 12 秒机制演示
node scripts/framecode.mjs init --project ~/Films/hello --motion-demo
cd ~/Films/hello && npm ci && cd -

# 技术审片 → 草稿渲染
node scripts/framecode.mjs review --project ~/Films/hello
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/draft.mp4
```

然后打开 `~/Films/hello/review/` 看帧、按原速播放 MP4，诚实地写 `review/visual-review.json`，之后才：

```bash
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/final.mp4 --final
```

> 环境变量：`FRAMECODE_CHROME` 指定浏览器，`KINETIC_FFMPEG` 指定自编译 ffmpeg。

## 在 Codex 里使用

本仓库本身就是一个本地插件市场：[`plugin/`](plugin) 是插件，[`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json) 是市场入口。

- 在 Codex 中打开本仓库，启用 **代码动画设计 · 统一版**；或把本地插件目录指向 `plugin/`。
- 调用 `$code-animation-design-studio`。
- 完整创作流程见 [`plugin/skills/code-animation-design-studio/SKILL.md`](plugin/skills/code-animation-design-studio/SKILL.md)。

## 在 DeepSeek Harness 里使用

CLI 不绑定具体宿主——任何有 shell 的 Agent 都能驱动。DSH 还支持直接软链 Skill：

```bash
git clone https://github.com/YanKaFei/code-animation-design-studio.git ~/code-animation-design-studio
for s in ~/code-animation-design-studio/plugin/skills/code-animation-design-studio*; do
  ln -sfn "$s" ~/.dsh/skills/"$(basename "$s")"
done
```

之后直接说 `$code-animation-design-studio`，或调用 CLI：

```bash
node ~/code-animation-design-studio/plugin/scripts/framecode.mjs capabilities
```

> 本项目的分析实测——doctor、4/4 冒烟、31 张审片静帧、360 帧 MP4 渲染、参考视频拆解——全部在 **DeepSeek Harness** 中执行。详见 [`docs/DSH.md`](docs/DSH.md)。

## 能力与状态

| 能力 | 做什么 | 渲染器 | 状态 |
|---|---|---|---|
| `StructuredInformationField` | 信息场为锚点让出阅读空间 | SVG | `INTEGRATED / NOT_VALIDATED` |
| `VisualCarrierTakeover` | 两段式载体跨剪辑交接 | SVG | `INTEGRATED / NOT_VALIDATED` |
| `TypographyMaterialField` | 宏观文字 ⇄ 持续材料场 | SVG | `INTEGRATED / NOT_VALIDATED` |
| `SpatialStage` | 有限 2.5D 平面舞台与深度投影 | ThreeCanvas | `INTEGRATED / NOT_VALIDATED` |
| `TypographyTransformation` | 旧版字形变换，部分迁移 | SVG | `PARTIALLY_TRANSFERRED` |
| `ProceduralGlyphRadialField` | 实验性字形场 | SVG | `EXPERIMENTAL` |

运行 `node scripts/framecode.mjs capabilities` 可得到机器可读的真相。**"集成"只代表接进了渲染路径，不代表已经被一部真实作品验证。** 四个能力目前都不是 `VALIDATED`——CLI、文档和这张表都如实这么写。

## 质量闸门，不是感觉

<img src="assets/media/terminal.png" alt="doctor、review、render 与最终闸门" width="100%">

- `preflight` 在渲染第一个像素之前，拒绝项目源码里的非帧动画。
- `review` 对每个事件的起点、峰值、峰后、落定取帧，再做重复 seek；像素不同就是硬错误。
- `render` 先写同卷临时目录，复查 film 与源码哈希，再用独占硬链接发布——不会覆盖你上一版。
- `render --final` 要求一份**当前源码**的审片记录，覆盖原速观看、听审与全部 score 峰值。技术通过永远不等于审美通过。
- `qa-evidence` 产出哈希绑定的证据包：视频、计划、源码、静帧、短片、检测器适用性。

## 诚实的边界

- **内部 Alpha**（`3.0.0-alpha.7`）。不是完成态的 3.0，四个已集成能力还没有被真实导演作品验证。
- **实际只验证 macOS arm64**：ffmpeg、Chrome 路径与 `say` 语音链路都是 macOS。Windows / Linux 未测试。
- **不打包 ffmpeg / ffprobe**（GPL 与体积原因），需要自行安装；缺什么 `doctor` 会告诉你。
- **CLI 不负责创作。** 创意推理与项目代码由 Agent 完成；CLI 只做校验、编译、渲染。
- **最终交付必须人工审片**——这是流程约束，不是"宿主级密码学证明"。
- **不包含：** AI 视频生成、云端渲染、多人协作。

## 仓库结构

```
.
├── assets/                  横幅、演示视频、短片片段、终端卡片
├── docs/                   仓库级文档（DSH 接入等）
├── plugin/                  Codex 插件本体
│   ├── skills/              8 个 Agent Skill
│   ├── scripts/             48 个 CLI 命令与工作流
│   ├── runtime/             浏览器 / 音频 / 渲染运行时
│   ├── templates/remotion/  Remotion 模板、MotionIR、能力渲染器
│   ├── schemas/             film、IR、音乐时间轴、建构计划
│   ├── docs/                架构、审片协议、迁移、参考库
│   ├── vendor/              5 个哈希固化的参考包与许可
│   └── examples/            创意与导演样例
└── .agents/plugins/         本地 Codex 市场入口
```

## 文档

| 文档 | 内容 |
|---|---|
| [统一创作工作流](plugin/docs/UNIFIED_INTERNAL_ALPHA_WORKFLOW.md) | Brief → 建构计划 → 路由 → 编译 → 审片 |
| [MotionIR v1](plugin/docs/architecture/MOTION_IR_V1.md) | 全局帧、实体、事件、共享元素 |
| [项目模块创作](plugin/docs/PROJECT_MODULE_AUTHORING.md) | 编写与批准项目级代码 |
| [审片证据协议](plugin/docs/QA_EVIDENCE_PROTOCOL.md) | 哈希绑定与失效规则 |
| [参考效果库](plugin/docs/REFERENCE_LIBRARY.md) | 5 个参考包、49 种转场、8 种语法 |
| [版本兼容与迁移](plugin/docs/STUDIO_COMPATIBILITY.md) | 接续 2.1 工程 |
| [第三方来源](plugin/THIRD_PARTY.md) | 版本、许可与集成范围 |

## 许可与致谢

本仓库自有代码以 **MIT License** 发布——见 [LICENSE](LICENSE)。随包第三方内容保留各自许可：Remotion、Three.js、threejs-previz、Archivo / IBM Plex Mono / ZCOOL 字体，以及 5 个 MIT 参考包。**不分发** FFmpeg 二进制；若你自行加入，需遵守 GPL 义务。完整说明见 [plugin/THIRD_PARTY.md](plugin/THIRD_PARTY.md)。

<p align="center">
  <sub>由 <a href="https://github.com/YanKaFei">SaltCoffee</a> 制作 · 中文 · English · 한국어 · 日本語 · Français</sub><br>
  <sub>如果它帮你省下了一次渲染，一颗 Star 能让更多做动效的人找到它。</sub>
</p>

---

## 视觉生态矩阵

八个仓库，一条从剧本到成片的视觉生产链。每个仓库可以单独使用，也可以按需拼接；五种语言版本各自独立，中文为主版本。

| 模块 | 简介 |
|---|---|
| [Costume](https://github.com/YanKaFei/Costume-Director-Vault-Starter) | 服装视觉知识库：结构、材质、单品与完整造型 |
| [Art](https://github.com/YanKaFei/art-aesthetic-vault-2.0) | 艺术风格库：把视觉语言拆成可验证的参考与提示词 |
| [ASCII Cinema](https://github.com/YanKaFei/ascii-cinema-engine) | ASCII 电影引擎：240×120 字符帧与确定性渲染 |
| [ASCII H3](https://github.com/YanKaFei/ascii-h3-director) | ASCII / 动态字体导演：把一句话编译成变形链 |
| [2D MV](https://github.com/YanKaFei/2d-limited-mv-studio) | 2D 动画 MV 工坊：一张角色图、一首歌、一条成片 |
| [Virtual Heroine](https://github.com/YanKaFei/virtual-heroine-atlas) | 虚拟女主角图鉴：132 位角色的设计与传播拆解 |
| [Code Animation](https://github.com/YanKaFei/code-animation-design-studio) | 代码动画设计工坊：MotionIR → Remotion → MP4 |
| [Kitten Punch](https://github.com/YanKaFei/kitten-punch-screenwriting) | 剧本诊断与编剧强化：14 道证据式 QC |

<p align="center"><sub>视觉生态矩阵 · Visual Ecosystem Matrix</sub></p>
