# Code Animation Design · Unified Internal Alpha Candidate

这是合并 2.1 与 0.2 的统一内部 Alpha，未对外正式发布。本候选使用 `code-animation-design-studio` / `3.0.0-alpha.7` 独立身份；具体候选版本须以独立 ZIP 的 SHA-256 和外部构建清单区分。不得在未审查前覆盖已安装插件。

## 正式集成范围

同一 CapabilityRegistry 有 StructuredInformationField、VisualCarrierTakeover、TypographyMaterialField、限定 2.5D 的 SpatialStage。均为 `INTEGRATED / NOT_VISUALLY_VALIDATED`。执行路径保留 MotionIR → Remotion。MusicTimeline、歌词时间数据、参考视频分析和导演候选属于有边界的工作流，不代表音乐导演或任意参考自主学习通过。

## 本候选的统一入口

从 `skills/code-animation-design-studio/SKILL.md` 的 `creative-start → VisualConstructionPlan/v2 → creative-route` 开始。FAST 用 Codex 编写的 DirectorPlan，经 `creative-compile-director` 做计划溯源与能力覆盖校验；CUSTOM CODE / HYBRID 用 `creative-scaffold` 创建隔离项目，Codex 编写可执行模块，由 `authoring-validate` 静态校验并统一编译 MotionIR。新代码的实际求值、乱序取帧和浏览器渲染需另行取得对冻结 Execution Manifest 的事前批准。

HYBRID 仅支持一个项目模块与 StructuredInformationField 的已证明耦合接口。旧 `director-create`、`authoring-create` 保留兼容，但其直接入口不具备新 Router 的完整建构判断。不能将它们当作 AUTO 的默认路径。

真实 MP4 可使用 V4.1 `qa-evidence` / `qa-evidence-verify` 绑定哈希、帧、短片、Visual Intent 和验证器版本。技术诊断不自动决定作品审美。归档的邻接接力实验没有进入正式 CapabilityRegistry。

操作、安装和限制详见 `docs/UNIFIED_INTERNAL_ALPHA_WORKFLOW.md`、`docs/PROJECT_MODULE_AUTHORING.md`、`docs/QA_EVIDENCE_PROTOCOL.md`。本候选依赖 Node、Chrome、锁定的 Remotion/npm 依赖，内置 FFmpeg 目标为 macOS arm64；跨平台运行未经验证。

3.0.0-alpha.3 加入 [Director’s Desk](docs/STUDIO_DIRECTION_WORKFLOW.md) 和项目模块 v2 的局部 `ink-screen` 图元。候选没有改变核心 MotionIR、Remotion、导演选择或执行批准的语义。审片记录属于人工反馈，不能作为执行批准或商业质量认证。

3.0.0-alpha.4 新增参考机制模块、项目图元、转场和采样出口；参见 [REFERENCE_EFFECTS](docs/REFERENCE_EFFECTS.md)。

3.0.0-alpha.5 内置五个固定版本资料包及花叔 49 种转场和 8 种片段语法适配，以及 Lemo CRT。源码阅读、实际动画入口、未授权或依赖外部资产的效果分开显示。
