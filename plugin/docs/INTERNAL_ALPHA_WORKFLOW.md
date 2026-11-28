# Internal Alpha · 从自然语言到可审查影片

这是未安装的候选 ZIP 工作流，不是 3.0 发布说明。先解压 ZIP，在其中的 `plugin/` 执行命令。运行环境：macOS arm64、Node ≥22、Chrome、CoreText/clang、Python 3 + Pillow；包内包含 FFmpeg 和固定 Remotion 模板，生成工程的 npm 依赖在首次预演时安装。其它平台未经此轮验收。

```bash
cd /path/to/unzipped/plugin
npm ci
node scripts/framecode.mjs doctor
node scripts/framecode.mjs capabilities
node scripts/framecode.mjs director-create --brief-file /path/to/brief.txt --project /path/to/empty-project
node scripts/framecode.mjs director-render --project /path/to/empty-project
node scripts/framecode.mjs director-quality-audit --project /path/to/empty-project
# 看过四条动态预演后，可以切换方案，不需要改 MotionIR 或组件源码
node scripts/framecode.mjs director-select --project /path/to/empty-project --candidate 2
node scripts/framecode.mjs director-render --project /path/to/empty-project --final-only
```

`director-create` 写入原始 Brief、规范化 Creative Brief、四个 DirectorPlan、四个独立的 `film.json` / MotionIR 和方案清单。候选只调用正式 CapabilityRegistry 与现有 Remotion scene；某方案未选择的能力不会编译进它的 MotionIR。`director-render` 为四个方案渲染半尺寸动态预演，并将当前选定方案渲染为完整尺寸 MP4。用户可选择方案，但目前还不能用任意一句自然语言精确修订每个导演参数；细修仍需工程师或后续产品入口。

预演会自动生成 `DIRECTOR_PREVIEW_QUALITY.json`，每个候选的 `review/render-quality/quality-audit.json` 和 `visual-state-sheet.png`。已有预演可用 `director-quality-audit` 单独复查，不重新渲染。报告按 VisualState 取五个阶段帧及阅读窗口样本，记录亮度、相对计划背景的占用，以及已有 TypographyMaterialField 的真实字形墨迹边界。它附带 Visual Intent Contract 供逐场审片；这些数值只用于定位偏差，不给艺术质量自动评分。采样不能替代正常速度观看。质量检查方法与边界见 [VISUAL_QUALITY_AUDIT.md](VISUAL_QUALITY_AUDIT.md)。

解析器只识别明确的主题、时长、浅/深色、黑白红色、字体/信息场/空间/冲击/克制等意图线索。默认输出 1920×1080、30 fps；时长支持 5–30 秒。无法推断的内容按中性策略处理，并保留原始 Brief。它不会访问网络大模型，也不会对每一个新主题自动生成新 Capability。候选初选依据结构与 Brief 匹配，不是视觉质量判断；必须审看预演和最终影片。

参考视频入口 `study` 只解码、抽帧、分组并给出音频攻击候选。人工或 Codex 仍需将观察转为机制说明、Visual Grammar、Capability Proposal 和迁移测试。`study` 不能自主开发任意新 Capability。

真实音乐入口为 `scripts/audio-analysis.py` 和 `scripts/music-timeline.mjs`，歌词时间轴由权威文本与可信时间证据建立。没有音频和权威歌词时不得用合成音乐或假时间冒充真实音乐验收。
