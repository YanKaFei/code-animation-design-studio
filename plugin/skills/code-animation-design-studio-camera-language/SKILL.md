---
name: code-animation-design-studio-camera-language
description: 扩充或修复代码视频的镜头语言、空间穿越、跟踪、遮挡揭示、视线交接和剪辑。选择有信息目的的观察方式，编写绝对时间相机代码，并验证真实投影与可见性。
---

# 镜头语言

## 代码动画设计 2.1 路由

默认编辑作品工程 src/components。二维动态排版用 score.camera + cameraState 改变世界观察窗；真实三维用 @remotion/three 的 ThreeCanvas，Space.props.cameraRecipe 已实际接入12种配方。position/lookAt/FOV 由 useCurrentFrame/fps 直接求值，不能用 R3F useFrame 的 delta 积分。字幕保留屏幕阅读层；主视觉文字可以成为世界对象、遮罩或转场载体，不统一锁成固定标题。先用新 CLI review/render 取样；仅精确重导出旧作品才使用旧引擎路径。


先确定本镜头新增的信息和最终证据，再选择相机。对强烈穿越需求，保留加速、经过、转向、落位和停顿的差别；相机运动需要空间标尺和遮挡关系。

读取 [shot-grammar.md](references/shot-grammar.md)。插件根目录在本文件上两级。新模板 src/lib/camera-recipes.mjs 是12种配方的实际取样入口，Space读取cameraRecipe；每条配方仍需按主题适配几何并验证遮挡。runtime/camera-library.mjs 与 runtime/browser.mjs 属于旧后端，不把旧引擎默认编排与新版配方选择混为一谈。

## 工作步骤

1. 写当前 shot 的信息：主体做什么、观众先看见什么、运动之后新看见什么。
2. 至少检查景别、高度、运动族、target 的归属、主体与相机的相对运动、转场依据。重复时找缺失维度，而非单纯增加距离和速度。
3. 每段写 position(t)、target(t)、FOV(t)、roll(t)、subject(t)。用公共绝对时间求值，重播和乱序取样不能改变状态。路径、视线、滚转分别有明确的到站时间。
4. 运镜完成后让证据停留可读。横移揭示要有真实前景物体，并检查终点投影与射线；主体在视锥内不代表未受遮挡。匹配切要保存可识别锚点、方向和对象身份。
5. 先改源代码与 scene 几何，再编译和导出，观看动作开始、最快处、交接、落位关键帧。空间参考库存在时检索 `shots search`，不要将镜头配方混作美术风格层。

源码与许可记录：[github-study.md](references/github-study.md)、[source-versions.json](references/source-versions.json)。旧研究报告提到的原工程路径是来源记录，运行时使用本插件的 runtime 文件。
