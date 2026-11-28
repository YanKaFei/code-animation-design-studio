# 四仓库分析与融合升级

分析日期：2026-10-03。依据 GitHub README、许可证、依赖清单和选定源码；旧插件依据本机 1.0.3 实现。本文未把源码检查说成完整观看 trailer 成片，也未把示例片的技术通过说成专业审美保证。读取清单与提交见 repository-sources.json。

## 建议与新名字

**帧码导演 · FrameCode Director**。核心是“内容 → 镜头 → 时间 → 组件 → 审看 → 成片”。原技术包身份 kinetic-code-studio 保持，升级 2.0.0，原技能入口兼容。

使用 Remotion 做主时间线与导出，SVG 做小型矢量语言，Three.js 做有信息目的的空间段落；旧后端保留重导出既有作品。trailer 提供编排研究，svg-net/SVG 不纳入默认运行依赖。

## 四个仓库分别解决什么

| 仓库 | 已确认内容 | 融合方式 | 不能解决的事 |
|---|---|---|---|
| [SVG-Loaders](https://github.com/SamHerbert/SVG-Loaders) | 小型纯 SVG loading 动画；原文件使用 animate/animateTransform；MIT | three-dots、bars、tail-spin 改为 frame/fps 数值属性，作为状态/反馈组件 | 不能提供整片叙事、分镜或渲染时间线 |
| [svg-net/SVG](https://github.com/svg-net/SVG) | C# 的 SVG 1.1 读、写、渲染库；.NET 与 System.Drawing；MS-PL | 当前只研究，不安装；确有既有 .NET 素材处理管线才考虑独立适配 | 不是 React SVG 动效库，不应把 C# 库当 Node 模块 |
| [remotion-dev/trailer](https://github.com/remotion-dev/trailer) | 完整宣传片项目：Sequence、代码框、Logo、终端、录屏、独立声音、位移/淡入转场；package.json 使用 Remotion ^3.0.0 | 研究长短镜头、真实使用证据与视觉桥接；新写自己的组件与内容 | 不是通用视频框架；依赖需要现代化；未发现仓库许可证文件，因此不复制其源码/字体/媒体 |
| [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | React 组件与 Composition、帧驱动属性、renderer/bundler/CLI、Player 和扩展包；4.0.532 已查询并固定 | 新主引擎，生成完整可编辑工程，实际调用 bundler + selectComposition + renderStill/renderMedia | 框架不自动给出好剧本、中文排版或审美；需内容契约和审看 |

源文件举证：[SVG three-dots](https://github.com/SamHerbert/SVG-Loaders/blob/561eacac2f46e2b02e48df547324dcea94a6a1c5/svg-loaders/three-dots.svg)、[SVG.NET 项目](https://github.com/svg-net/SVG/blob/e74a8b0c9a1c52e02a3fe1580bde52453fd96a94/Source/Svg.csproj)（以 repository-sources.json 中真实 SHA 为准）、[trailer Main](https://github.com/remotion-dev/trailer/blob/63c2a66f2c7780f64c85c26e5f872daa31d9545c/src/Main.tsx)、[Remotion 帧驱动要求](https://www.remotion.dev/docs/animating-properties)。

Remotion 的源码可见不等于 MIT。[当前许可证](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md)区分个人/符合条件的组织与公司许可，并限制把 Remotion 派生版本转售或再许可；本插件将它作为正常外部依赖，没有整仓搬运再包装。未来对外发行须复核当时许可和旧包保留的第三方材料。

## 原插件为什么容易让人觉得“不行”

这些是源代码确认的机制限制，并非对所有历史成片的审美结论：

1. **内容仍依赖生成通用卡片。** runtime/plan.mjs:21–27 的任意主题基线是“看清问题→连接线索→探索路径→三个层次→CTA”。主题更换后表达结构很容易保持不变；skill 虽要求 Codex 写专属 brief，CLI 又提供了可直接渲染的通用回退。
2. **编排空间被校验器锁住。** plan.mjs:30–32 强制 4–10 场景、限定 CAMERAS 对应 kind、每镜 2–6 个 items、末镜必须 cta。实验镜头库的丰富度不等于主影片会用到全部动作。
3. **节奏被平均分时。** plan.mjs:36 的 step=duration/scenes.length；39 行旁白、标题阅读和落位也从该均分窗推导，无法按证明过程与理解难度调整。
4. **画幅参数被覆盖。** plan.mjs:35 直接 height=width*9/16，调用者传竖屏高度仍不能得到竖屏。
5. **seed 能变外观，但不替代主题结构。** plan.mjs:33–40 主要抽配色、camera/font/layout 与编曲，事实与信息推进由旧 spec 决定。同题新 seed 不能证明新表达。
6. **旁白可能被强压入时间窗。** runtime/audio.mjs 用 atempo 适配，允许最高到 2.1 倍；程序虽禁止截半句，仍可能牺牲自然语速。
7. **旧可编辑体验偏工程调试。** HTML 预览 + Canvas/CDP + FFmpeg 能真实出片，但扩展场景需改引擎并打包；缺少通用 React 组件时间线入口。既有随机 seek 校验仍有价值，升级保留并拓展。

因此，升级不能只增加 loader 或字体效果。需要移除主路径的结构锁定，让 Codex 对具体内容负责编写，再用验证检查其成片。

## 已实现的融合

```mermaid
flowchart LR
  B[创意与素材] --> I[信息推进与视觉来源]
  I --> F[film.json 独立镜头时长]
  F --> C[React / SVG / Three 专属组件]
  C --> R[Remotion Studio 与渲染]
  R --> Q[关键帧 / 乱序取帧 / 播放审看]
  Q --> O[MP4 + 可编辑工程 + 声音字幕]
  L[既有 plan 与引擎] --> K[保留 Three.js 后端]
  K --> O
```

- 新 scripts/framecode.mjs 不是文档占位：提供 doctor/init/validate/audio/review/render/studio/migrate。
- 新 film schema 不强制场景数上限、CTA 或固定 kind；component 注册到 registry，可新增完整专属场景。
- durationFrames 单镜定义，过渡从相邻镜正确重叠扣除；约束禁止三重重叠并保护阅读窗。holdFrames 是契约，组件仍需真实落定。
- width/height 原样用于 Composition；六种示例组件按横竖布局分支。支持参数不等于任意文案自动无溢出，关键帧检查负责这部分。
- SVG three-dots/bars 按原 values、begin、duration 插值；tail-spin 保留 .9s 旋转。没有浏览器时间驱动的 SMIL。
- ThreeCanvas 真实调用 @remotion/three 和 fiber；相机直接由帧号设定，不做 delta 积分。旧 cameraMoves/相机实验和原生产引擎继续保留。
- 新旁白按实测句长自然播放；超长立即报告对应 shot，要求扩时或缩文案。器乐合成是可复现的基础配乐，不宣称替代专业作曲。
- review 导出起止、落定、转场关键帧并做真实重复渲染探针。render 记录技术成功与人工审看状态，绑定 film、源码、public 资产与依赖锁的 hash。
- 所有 Remotion 包固定 4.0.532；生成工程提供 lockfile，插件本身不分发 node_modules。
- 新主技能 framecode-video + vector-motion；原入口与四个辅助技能保持可发现，root/兼容两个 manifest 同步；原 defaultPrompt 保留。

## 示例片的视觉依据

先语义检索“信息图形 排版 几何”，比较新几何、几何精密线条信息图留白、极小几何冷面文学梗，再精确检索瑞士国际主义。采用 Swiss Style 的网格、无衬线、层级与黑/纸白/单一红色强调层。展示片平面段落按正交构图；三维段落只沿用配色与秩序，不把三维透视说成瑞士风格 camera 层。compose 没有报告冲突或移除条目。

标题运动参考独立 brace-expand 镜头卡：括号距离绑定文字裁切，落定后留阅读。知识库卡为人工拆解参考，非逐帧实测结论。保存 visual-sources.json。新片为插件功能演示，不复制 trailer 成片/字体/Logo/音轨。

## 已知边界与验证记录

实际通过哪些检查、看过哪些帧、是否听音、安装结果，见交付根目录 验证记录.md。当前不是无素材生成写实演员的 AI 视频服务，也未实现通用 SMIL 解释器、自动词级强制对齐、完整非线性剪辑软件或自动审美评分。已提供可继续编码扩展的真实生产主路径。
