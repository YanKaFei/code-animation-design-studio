---
name: code-animation-design-studio-vector-motion
description: 为代码视频编写可逐帧复现的 SVG 矢量动效、符号状态、路径和形状转场；改造浏览器 SMIL 参考，检查乱序 seek 与阅读性。
---

# 帧驱动矢量动效

先明确形状承担的信息：等待、反馈、流程、数量、关系或交接。查本机视觉库与独立镜头卡，不能把 loader 当作影片主叙事。

SamHerbert/SVG-Loaders 提供 MIT 微动效参考；本插件已把 three-dots、bars、tail-spin 的 SMIL 属性移到 `templates/remotion/src/lib/svg-motion.mjs`，React 展示在 VectorMotif.tsx。dots/bars 按原 values、begin、duration 逐段插值；tail-spin 保留圆弧/渐变结构与 .9s 旋转。源与许可记录在 THIRD_PARTY.md。

扩展时逐项记录 viewBox、values/keyTimes、begin、duration、repeatCount、calcMode、transform-origin。不要声称当前数值 helper 是通用 SMIL 解析器，它只支持已改写的线性数值序列。复杂 spline、repeatDur、additive、事件 begin 需分别实现和测试。不要将原 <animate> 或 animateTransform 直接丢入 Remotion 作为确定性动画。

用 useCurrentFrame / fps 为唯一钟；frame 可含小数，以便取样。状态不累积。检查同一帧在 0→100→24 和 24→0→24 的输出，转场中叠加 SVG 的 gradient/mask/clipPath id 需要唯一。循环与章节切换要有有意的相位和交接。等待图标不能表达已完成，循环不能掩盖阅读停留。

可用 @remotion/paths 做路径长度/切分；新增 path 绘制或变形要按实际 API 编码。svg-net/SVG 是 .NET SVG 1.1 读写渲染库，不是此组件的 JS 依赖或动效引擎。
