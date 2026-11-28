---
name: code-animation-design-studio-framecode-video
description: 用代码导演并渲染视频。适用于代码动画、品牌宣传、产品演示、知识解释、矢量动效、动态图表与平面/三维混合视频；交付 MP4、声音、字幕、可编辑 Remotion 工程，并兼容原代码视频工坊。
---

# 代码动画设计（framecode-video 兼容入口）

统一入口是 [$code-animation-design-studio](../code-animation-design-studio/SKILL.md)。新作从该入口的视觉建构与路由起步；以下保留 2.1 制作手艺、镜头、声音与审片规范。在 CUSTOM/HYBRID 中不要用本页通用工程步骤改动受保护的注册表和渲染器。

输入创意后，持续完成内容、分镜、编码、审看和成片。默认后端是 Remotion。用户指定旧后端、精确重导出旧作品时使用兼容 Three.js 后端。插件根目录是本文件上两级；输出写入当前可写工作区，不依赖此前对话目录。

## 先决定内容

1. 明确受众、用途和观看终点。缺少普通制作参数时自行选择，通常 24 秒、1920×1080、30fps；用户要求、设备和原素材优先。不能编造品牌事实、医疗效果、真实指标或优惠。只问会改变内容方向的缺失信息，继续无依赖工作。
2. **本机视觉任务必须先检索** `~/Desktop/知识（能指）库/art-aesthetic-vault/.repo/artvault.py`：描述性需求先 `search --semantic`，从 2–4 个相关候选中选；最终设计用 `layers` 和 `compose`，保存来源与移除冲突。镜头用独立 `shots search/show`，不作为艺术风格层。pinterest 投递箱先客观 scan，归档须用户明确授权。库不可用时如实说明，不编造检索。
3. 按信息变化建立镜头：观众之前知道什么、本镜新增什么、谁/什么形状承载、可见动作、交接目的。叙事/分镜类任务按可用的 shot-information-progression、professional-storyboard-director、cinematic-audiovisual-language 技能完成相应职责；这些全局技能不是本插件自带依赖，不可假装已加载。
4. 阅读 [authoring.md](references/authoring.md)。写本主题的 `film.json` 与 React/SVG/Three 组件。镜头数、段落时长、结尾表达都由内容决定，不强制 CTA、不平均分时，不把所有主题塞入示例组件。**任意主题的新作不得直接沿用演示工程只替换标题。**

## 制作流程

```bash
node <plugin-root>/scripts/framecode.mjs doctor
node <plugin-root>/scripts/framecode.mjs init --project <new-project> --spec <authored-film.json>
# 在生成的工程运行 npm ci --cache <writable-cache>
node <plugin-root>/scripts/framecode.mjs validate --project <project>
node <plugin-root>/scripts/framecode.mjs audio --project <project>
node <plugin-root>/scripts/framecode.mjs review --project <project>
node <plugin-root>/scripts/framecode.mjs render --project <project> --out <new-video.mp4>
```

- 在工程中编辑 `src/registry.tsx` 注册专属组件。例子是起点，不是有限场景分类。`npm run studio` 可以预览；预览不等于完成 MP4。2.1 提供 KineticText、SymbolField、MotionDesign 与可用的12种相机配方；先读新主技能的 motion-authoring，不把它们又当固定页面模板。
- 所有动画来自 `useCurrentFrame()`；用 `spring/interpolate` 和确定性随机。SVG SMIL/CSS 动画、Date.now、Math.random、R3F delta 积分不能作为影片时间。参考 `$code-animation-design-studio-vector-motion`；复杂三维用 `$code-animation-design-studio-camera-language`。
- 阅读停留与转场占用单独预算。`film.json` 给每镜 `durationFrames/holdFrames`，后一镜的 transition 从前镜中重叠扣除。旁白先测量，超长时缩文案或扩镜头，**新后端不自动加速旁白**。
- 程序配乐和本地语音由 CLI 生成；其他语音/音乐用已授权且可用的服务或用户音轨。没有语音时 `--no-voice` 并注明。句级字幕不宣称词级识别。已有录音可直接放 `public/`，配置 audio 与标准 Caption JSON。
- `review` 渲染起止、落定和转场帧；有 score 时额外渲染动作起点、峰值、峰后和落定，并检查真实重复取帧。Codex 必须实际查看关键帧与成片，检查字形、裁切、遮挡、状态变化、转场、停顿、声音峰值和同步。修复后补查；技术成功不能代替审美判断。普通render交付技术草稿，render --final要求当前hash的真实播放/听审与峰值记录。
- 阅读 [quality.md](references/quality.md)，填写带当前 film/source hash 的 `review/visual-review.json`，真实记录查看范围。无法播放/听音时列出限制，不能伪造通过。
- 渲染器依赖的 Remotion 包全都固定同一版本。缺依赖时安装至作品工程，不能把 node_modules 打进插件。跨平台能力以实际验证为准。

## 交付与兼容

交付可播放 MP4、film.json、可编辑工程与 lockfile、seed、配乐/旁白分轨、Caption JSON/SRT、视觉来源、关键帧和真实检查报告。用绝对路径展示成片。

旧 `$code-animation-design-studio-one-line-video` 是本技能入口；保留 `$code-animation-design-studio-camera-language`、`$code-animation-design-studio-kinetic-ui`、`$code-animation-design-studio-music-director`、`$code-animation-design-studio-remotion-captions`。旧 `scripts/video.mjs` 可继续精确使用旧 plan/engine。`framecode.mjs migrate` 是内容迁入，不是像素或相机一致性承诺。新项目优先使用新主引擎，不因旧文档示例再次回到固定六段模板。

Remotion 是外部依赖，按上游许可使用；trailer 只作编排研究，没有复制其源码、Logo、音乐和视频。svg-net/SVG 仅在确有 .NET 素材处理需求时另行集成，当前不是依赖。来源见 `docs/repository-analysis.md` 与 `THIRD_PARTY.md`。
