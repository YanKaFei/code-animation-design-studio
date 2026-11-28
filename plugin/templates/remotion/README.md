# 代码动画设计 · 可编辑作品工程

`film.json` 管内容和事件时间；`src/registry.tsx` 注册组件。默认 init 是占位起点，`--motion-demo` 是原创机制示范，新主题应重新编排。`src/components/KineticText.tsx`、`SymbolField.tsx` 和 `MotionDesign.tsx` 可直接改写；`Space` 接受 `props.cameraRecipe`。

安装 `npm ci --cache ./work/npm-cache`，预览 `npm run studio`，检查 `npm run typecheck`。`npm run render` 是标准 Remotion 导出，不自动完成插件审片。生产流程使用插件 `scripts/framecode.mjs` 的 validate/audio/review/render；最后保留源码、lockfile、音轨和审片记录。

`public/Archivo.ttf`、`IBMPlexMono-Bold.ttf` 与 `ZCOOLQingKeHuangYou-Regular.ttf` 提供可携带拉丁/中文字体，许可在 licenses。中文只有真实 Regular 字重；更粗样式可能由浏览器合成，不能当成可变字体。

`film.score.events` 的 start/peak/end 和 camera 的 frame 均为整片绝对帧；一镜 MotionDesign 直接使用它，多镜组件应换算全局时间。音效 cue 与 review 探针读取同一事件。改变 fps 或长度必须同时调整事件帧。

参考实现指南见插件 `skills/code-animation-design-studio/references/motion-authoring.md`。原品牌、文字、音乐与视频未被打包；本示范是学习机制后的原创编排。

本工程锁定 Remotion 4.0.532（自有许可证，非 MIT）；Three.js 与 SVG-Loaders 为 MIT。许可证副本在 licenses；使用前按自身组织与用途确认上游许可条件。
