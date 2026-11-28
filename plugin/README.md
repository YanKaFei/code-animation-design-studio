# 代码动画设计 · 统一版

调用 `$code-animation-design-studio`。本版合并 Kinetic Code Studio 2.1 的制作流程及 0.2 的项目级代码工作台。新创意先经 VisualConstructionPlan 和 Creative Router，再用同一个 MotionIR / Remotion 执行。镜头、动态图形、配乐、字幕等专用技能共用这个主入口。

已有 2.1 项目见 [迁移指南](docs/STUDIO_COMPATIBILITY.md)；新项目见 [统一创作工作流](docs/UNIFIED_INTERNAL_ALPHA_WORKFLOW.md) 与 [项目代码工作台](docs/PROJECT_CODE_WORKBENCH.md)。当前为内部 Alpha；生成代码需事前批准，作品需真人审片。下文为历史能力说明。

## Capability Integration 01

`StructuredInformationField` is now owned by the Remotion template and available through `CapabilityRegistry`, `MAKE_ROOM_FOR_ANCHOR` MotionIR events, and an SVG renderer. Use `framecode.mjs init --intent '让背景文字为“标题”让出阅读空间。' --project /absolute/project` to plan a generic field without writing JSON. See [capability API](docs/capabilities/structured-information-field.md) and [reference-learning maturity gates](docs/REFERENCE_LEARNING_GATES.md). This is a focused integration, not a full 3.0 or completed MV.

用代码编排文字、符号、图形、镜头与声音，交付可编辑工程和 MP4。原「帧码导演」与「代码视频工坊」入口保留；统一版安装身份为 `code-animation-design-studio`。

主入口：

> 用 $code-animation-design-studio 学习我的参考视频，先拆解制作机制，写一个最难的 8–12 秒实片验证，再完成新动画。不要直接套演示片换标题。

## 本次升级

用户提供的超宽开场片经过全片解码、101 个带时间码样本与五张分组图检查。提炼字形错峰、符号密度、共享元素接力、繁简转换和动作节奏；原作者软件及工程未知。详见 [参考机制案例](skills/code-animation-design-studio/references/reference-opening.md)。

- 新增 `KineticText`：逐字拼装、挤压回弹、分裂、散开、波形、乱码解析、描边到填充。是字形变换编舞，不冒称字体轮廓 morph。
- 新增 `SymbolField` 与持续世界 `MotionDesign`：字符纹理、圆环接管、原创星形到箭头路径变形、词场遮罩成字、二维镜头轨迹。
- 新后端 `Space` 实际读取 12 种三维相机配方。需作者同时设计几何和遮挡，不能只填镜头名称。
- `film.score` 让动作、二维镜头、合成音效与审片探针共用绝对帧时间。新增 push/iris/zoom 基础转场。
- 打包 IBM Plex Mono 与中文 ZCOOL QingKe HuangYou 授权字体；旧 Archivo 保留。
- 新增参考视频 `study` 命令；review 检查动作起点、峰值、峰后、落定与重复 seek。平面默认软件渲染减少 GPU 像素误差；内置三维 Space 默认 ANGLE，自写 WebGL 可用 --gl 指定。
- 最终导出新增真实审片门槛：当前源码、原速观看、音轨听审、峰值查看记录；普通 render 可导出草稿。技术通过不等于审美通过。

## CLI

```bash
node scripts/framecode.mjs doctor
# 在插件目录安装字体解析等运行依赖
npm ci --omit=dev --ignore-scripts
node scripts/framecode.mjs study --video /absolute/reference.mp4 --out /absolute/empty-study-dir
node scripts/framecode.mjs init --project /absolute/new-film --motion-demo
# 在作品工程运行 npm ci --cache ./work/npm-cache
node scripts/framecode.mjs validate --project /absolute/new-film
node scripts/framecode.mjs audio --project /absolute/new-film --no-voice
node scripts/framecode.mjs review --project /absolute/new-film
node scripts/framecode.mjs render --project /absolute/new-film --out /absolute/draft.mp4
# --scale 须产生偶数像素宽高，预览默认可直接使用原尺寸
# 完成诚实的 review/visual-review.json 后，最终交付加 --final
```

`--motion-demo` 是原创 12 秒机制演示；`--demo` 保留旧展示片；默认 init 仍是等待作者编写的占位起点，会报告占位警告。新主题使用 `--spec` 和专属组件。演示不能替代内容创作。

新工程 Node ≥22，Remotion 固定 4.0.532，需要安装 npm 依赖和本机 Chrome（可用 FRAMECODE_CHROME 指定）。当前内置 FFmpeg 为 macOS arm64；其他平台未经实机验证不宣称支持。

验证：发行 ZIP 内运行 `npm test` 会执行包内冒烟检查并显示检查范围。拥有源码的目录可运行 `npm run test:source` 执行全量回归；作品工程 `npm run typecheck`；真实视频需 review、render、查看和听审。2.1 本机验证记录见 [更新记录](docs/UPDATE-2.1.md)。技术样片仍需主观声音审查，不声称复刻参考原声或达到原作全部质量。

旧入口 `$framecode-video`、`$one-line-video`、`$camera-language`、`$kinetic-ui`、`$vector-motion`、`$music-director`、`$remotion-captions` 保留。没有新增 MCP、远程账户、上传或生成视频模型。

迁移：[docs/MIGRATION.md](docs/MIGRATION.md)；来源与许可：[THIRD_PARTY.md](THIRD_PARTY.md)。打包不包含原参考视频、原音轨、node_modules 或浏览器。

## Phase 1 source extension (not a full 3.0 release)

Explicit global/local timing, MotionIR v1 transform bindings and a persistent screen circle→portal proof are implemented. Existing film v2 and Remotion remain the rendering path. See docs/architecture/TIME_MODEL.md, MOTION_IR_V1.md and SHARED_ELEMENT.md. `templates/remotion/film.ir.json` is an eight-second two-shot engineering fixture; initialize it using `framecode.mjs init --spec ...`. Root tests now use the pinned TypeScript devDependency to exercise actual TSX timing.


## Phase 2 experimental source foundation

MusicTimeline/LyricsTimeline V1, isolated librosa analysis CLI, canonical frame normalization, authoritative supplied timing, provenance-preserving overrides and explicit MusicEventRef→MotionIR binding are added. This is PARTIAL: automatic real-song singing alignment and human listening QA remain NOT VALIDATED. It is not a full 3.0 release or automatic music director. See docs/research/MUSIC_LYRICS_TECH_EVAL.md and docs/architecture/MUSIC_TIMELINE_V1.md. Source dependency lock and deterministic fixture generator are included; Python environments/model weights are not bundled. Existing Shared Element implementation is unchanged.
# Capability Integration 04

The unified source now registers StructuredInformationField, VisualCarrierTakeover, TypographyMaterialField, and SpatialStage. SpatialStage is **INTEGRATED / NOT VALIDATED** within the 2.5D planar representation-handoff scope. See [SpatialStage capability](docs/SPATIAL_STAGE_CAPABILITY.md) for its bounded natural-language authoring API, formal MotionIR route, and limitations. This checkout is an isolated source snapshot and does not overwrite the installed 2.1 plugin.


- [Director’s Desk](docs/STUDIO_DIRECTION_WORKFLOW.md)：为导演计划绑定项目视觉约定，对已有预演制作逐段、带视频哈希的离线审片包，支持多画幅证据和人工修订记录。
- [局部印刷材料](docs/PROJECT_CODE_WORKBENCH.md#局部印刷材料-ink-screen)：在原有项目代码渲染入口中调用可控的 SVG 网点、叠印与套色偏移。
- [参考效果](docs/REFERENCE_EFFECTS.md)：三维点云、CMYK 近似分色、频谱材质、相机式转场、两倍采样输出以及帧钟著作配乐。
- [五仓参考效果库](docs/REFERENCE_LIBRARY.md)：离线搜索与导出，按需创建带 MotionIR 的参考转场工程。
