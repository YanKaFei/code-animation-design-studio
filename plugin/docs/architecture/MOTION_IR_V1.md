# MOTION IR V1 — Phase 1

IMPLEMENTED：最小编排层实际驱动 Remotion，不是旁路JSON。

```text
film v2 + film.motionIR v1
→ validateFilm / compileMotionIR
→ resolved timeline + per-entity property tracks
→ Film / Sequence / IRScene + SharedElementLayer
→ existing SVG and Remotion renderer
→ MP4 / timeline debug / seek evidence
```

film.json继续是CLI入口。motion-ir.json是本轮独立导出的同一IR数据；渲染使用film.motionIR，两者在交付校验中比对。不会默默从磁盘找同名JSON。IR的fps/尺寸/总帧数/shots必须严格匹配film，film.score与IR.score必须一致。schema仍film.version2，IR.version1；本轮不是完整3.0发布，插件安装identity及manifest版本保留2.1.0。

IR字段：version、frameSpace=global、fps、width、height、durationFrames；shots(id/startFrame/durationFrames/scene)；entities(id/kind=circle/space=screen/persistent/shotIds/initial)；events；sharedElements；score。entities引用连续有序的shotIds，并在跨镜头时要求persistent=true。

MotionEvent显式含timeSpace=global或local。local必须带shotId；start/end都是所声明空间中的整数。action.type=transform，properties支持x/y/scale/rotation/opacity/radius/strokeWidth的[from,to]。easing必须明确linear或smooth；smooth复用既有smoothstep。事件端点含在采样/调试活动区间内；end处到达to，随后保持to，entity寿命仍以镜头排他结束为准。

compiler把local事件转换为全片track。同entity/property通道拒绝时间重叠；允许相邻事件共享端点，但from必须等于上段to或初始值，避免隐性跳变。未知属性、无效entity/shot、非法时间、非有限状态、非正半径/scale、非法opacity、score分歧和bridge端点错位都会失败。

cueId可绑定既有score事件。必须满足事件全片start=score.peak，才接受该绑定。fixture cue-stroke的strokeWidth从8→14→8，150开始；同score还驱动现有SFX和QA，IRScene指示灯在150准确亮起。IR没有第二套声音时间。

职责边界：

| 状态 | 能力 |
|---|---|
| IMPLEMENTED | 时间域、实体引用、通道绑定、确定性状态采样、相机score适配、circle bridge、Remotion接入 |
| PARTIAL | screen circle geometry；portal内部内容由本轮专用adapter绘制；不是任意组件自动抽取/共享 |
| PLANNED | Music/LyricsMap、任意glyph/path morph、3D/world projection、Director、reference grammar compiler |

既有Scenes/Space/SVG/HTML不被重写。无motionIR的film继续运行。MotionDesign时钟修复属于2.1已有接口修复；其他示例动画代码不迁移进新IR。旧数值API保留兼容；新边界由显式wrapper及runtime检查保护。

确定性：输入IR/film/字体/seed固定，状态由frame纯函数得到，无墙钟或累积积分。实际PNG重复渲染证明仅限记录的Chrome/GL环境和检查帧；不保证任意浏览器或有损编码字节相同。

坐标约定：本阶段 `space: screen` 指2D影片像素画布坐标；最终屏幕bounds仍经全片score的2D相机变换，不是固定HUD坐标。没有实现world/projected空间。
