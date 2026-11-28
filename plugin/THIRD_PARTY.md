# 来源、版本与许可

本包为用户个人本地制作工作流。上游文件保留，改动记录如下。

| 来源 | 固定版本 | 集成范围 | 许可/记录 |
|---|---|---|---|
| [DevMartinese/threejs-previz](https://github.com/DevMartinese/threejs-previz) | 615b05622c5267ceb5c127c43c32e1bd87ebe8cf | cameraMoves 模块，真实调用 push/truck/arc/retarget | MIT，vendor/LICENSE-threejs-previz |
| Three.js | 0.186.0 | 预编译 WebGL 引擎内置 | MIT，vendor/LICENSE-three |
| [remotion-dev/skills](https://github.com/remotion-dev/skills/tree/a9b199e165505267eda1ed3e0ef3dd3567c43411/skills/remotion-captions) | a9b199e165505267eda1ed3e0ef3dd3567c43411 | captions 技能、转写/导入/显示参考 | 仓库 API 未提供许可字段；不标成 MIT，本包保存个人参考副本 |
| Archivo font | Archivo-w1000-700.ttf | 拉丁标签与界面字体 | SIL OFL，vendor/OFL-Archivo.txt |
| FFmpeg imageio-ffmpeg macOS arm64 distribution | 7.1 | 本地 H.264/AAC 编码 | 构建包含 GPL 组件；保留 GPL 与构建来源说明，见 vendor/FFMPEG-SOURCE.md |

Remotion skill 适配：frontmatter version 转到 metadata.upstream_version，以匹配本地 skill schema；补充原生后端路由，用户要求完整 MP4 时继续完成渲染，不受仅预览的默认例子限制。未声称调用 Remotion 渲染，也未迁入自动词级强制对齐。

研究参考而未整体安装：[Makio64/world zoom](https://github.com/Makio64/threejs-cinematic-world-zoom)、[yomotsu/camera-controls](https://github.com/yomotsu/camera-controls)、[Theatre.js](https://github.com/theatre-js/theatre)。提交见 camera-language/references/source-versions.json。

最初方法参考：[mexicat/pdoom-video](https://github.com/mexicat/pdoom-video)，及用户本地原视频。新宣传片脚本、scene/UI、合成音乐、CLI 与打包流程由本项目编写；不复制原作音轨、视频帧或声称与原作等价。


## 帧码导演 2.0 新增

| 来源 | 固定依据 | 实际范围 | 许可与复制状态 |
|---|---|---|---|
| SamHerbert/SVG-Loaders | 561eacac2f46e2b02e48df547324dcea94a6a1c5 | three-dots/bars/tail-spin 结构与曲线改成 frame/fps React 数值属性 | MIT，vendor/LICENSE-SVG-Loaders.md；Sam Herbert 原版权归属保留 |
| remotion-dev/remotion | npm 4.0.532；源码检查提交见 repository-sources.json | 作品工程的正常外部 npm 依赖；实际调用 core/bundler/renderer/cli/three | Remotion 自有许可，vendor/LICENSE-Remotion.md；不标 MIT，不把完整源码分发成自有框架 |
| remotion-dev/trailer | 63c2a66f2c7780f64c85c26e5f872daa31d9545c | 研究 Sequence 分段、证据镜头与视觉接力 | 未发现显式仓库许可证，未复制源码、媒体、字体、Logo 或声音 |
| svg-net/SVG | e74a8b0c9a1c52e02a3fe1580bde52453fd96a94 | 分析 .NET SVG 素材处理边界 | MS-PL；未集成依赖/二进制/源代码 |

新 TypeScript、film schema、CLI、自然语速音轨管线与技能流程为本次编写；保留原插件 runtime/vendor 材料与原归属。生成作品工程含使用字体/SVG/Remotion/Three 的许可副本，不包含 trailer 素材。旧 Remotion skills 的来源许可未决状态沿用原记录；本包为本机个人制作升级，不据此宣称所有内容可任意再发布。

## 代码动画设计 2.1 新增

| 来源 | 实际范围 | 许可与复制状态 |
|---|---|---|
| [IBM Plex Mono](https://github.com/google/fonts/tree/main/ofl/ibmplexmono) | 模板打包 Bold TTF，逐字与符号场使用 | SIL OFL，templates/remotion/licenses/OFL-IBMPlexMono.txt；保留字体文件原版 |
| [ZCOOL QingKe HuangYou](https://github.com/google/fonts/tree/main/ofl/zcoolqingkehuangyou) | 模板打包 Regular TTF，中文主视觉与文字 mask | SIL OFL，templates/remotion/licenses/OFL-ZCOOLQingKeHuangYou.txt；字体与许可证取自 Google Fonts 文件的 jsDelivr 镜像 |
| @remotion/paths 4.0.532 | 外部 npm 依赖的 interpolatePath；原创星形/箭头路径 | Remotion 许可；没有分发其完整源码 |
| 既有 threejs-previz 相机模块 | 复制进模板 lib，以适配纯帧求值的 12 种 cameraRecipe | 原 MIT 归属沿用，作品 licenses/LICENSE-threejs-previz 保留；移除不适用的实时循环示例注释 |
| 用户提供的超宽开场视频 | 学习与记录制作机制 | 原片、帧图、标识、原音轨不进入插件包；不推断原作者软件或工程来源 |

新动效模块、mask、路径、文案、事件表与合成配乐由本次编写。参考视频学到的方法不等于原作素材授权。视觉知识库七层内容作为人工风格解读使用，未宣称逐帧测量结论。


## Phase 2 analysis-only dependencies

librosa 0.11.0: ISC, https://github.com/librosa/librosa/blob/0.11.0/LICENSE.md. Ajv 8.20.0: MIT, https://github.com/ajv-validator/ajv/blob/master/LICENSE. Python transitive packages are installed by the user into an isolated analysis environment; requirements/music-analysis.lock.txt records the tested versions, not a grant of permission for all dependencies. No Python environment or ML weights is redistributed. All-In-One-Infer was benchmarked in scratch only; Essentia/WhisperX/MFA are not plugin dependencies. Source music fixtures are original deterministic synthesis, not licensed reference songs.

## Bundled reference libraries

The fixed revision, individual source hashes, and MIT licence locations for each bundled repository are recorded in `vendor/reference-packs/catalog.json`. The bundles reference RuiC-motion-reel (HRuiCcc), huashu-art-motion (alchaincyf), lemo-opuscar (LemoLab), awesome-design-md (VoltAgent), and awesome-design-skills (Bergside). Files with the `.source` suffix are shipped solely as readable code references. The opt-in Huashu Canvas transition adapter includes MIT-licensed transition code and retains its notice under `templates/remotion/src/reference/huashu/LICENSE`; the module scope, canvas API adapter and endpoint handling were changed. The original LemoLab CRT source is adapted under `templates/remotion/src/reference/lemo/`, retaining the MIT notice; the host handles input, frame ownership and missing-WebGL diagnostics. No third-party clips, brand assets, fonts, voices or artwork are newly redistributed from these libraries.
