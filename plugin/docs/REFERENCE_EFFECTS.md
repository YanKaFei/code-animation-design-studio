# Reference Effects

本功能是可调用的代码机制，并不等同于各参考仓库的示范片、画师语言、UI 主题或资产。用正式 Creative Router 根据项目需求选择；它不会随机选风格。现有 CapabilityRegistry、时钟、项目代码审批和 Remotion 不变；MotionIR 的内置模块允许列表新增一个技术演示，用原有 projectConstruction 事件拥有时间和模块，不增加时钟语义。

| 机制 | 正式接口 | 限制 |
|---|---|---|
| 三维点采样、相机、近远遮挡 | 项目模块 v2 输出 `point-cloud`：使用固定顺序的 `points: [{xyz, ink?}]` 或 `surface`（`knot/mobius/ribbon/superellipsoid`）；设置 `eye,target,rotation,fov,radius,rasterWidth,rasterHeight` 和画面区域 | 透视投影与每像素 Z-buffer；不是网格材质、体积光或通用曲面相交。每帧最多 24,000 点，单图元最多 130,000 个深度单元，合计 150,000；密度上限不是性能保证。 |
| 图片分色、网点、纸张和独立套准 | `node scripts/framecode.mjs reference-print-input --image local.png --out new-plates.json`；读取 `plates.c/m/y/k` 到 `ink-screen.plates[].coverageMap`。每版可独立用 offset/opacity，颜色、角度与网频另配。可选 `texture: {seed,tooth,mottle,fibre,inkVariation}` | PNG/JPEG，本地最多 32 MiB，预分色采样最长边 96；先把透明图像压到纸色。近似 CMYK 及墨量限制，没有 ICC 或按设备校样；纸纹是确定性的离散纹理，不是扫描物理材料。 |
| 黑体、窄带发射、单层薄膜干涉 | 模块 v2 `spectral-panel`：`mode` 为 `blackbody / thin-film / emission`；范围单位 K 或 nm。设置 `angle,index,substrateIndex,kelvin,exposure`。源代码有按波长计算的 `spectrumRgb` ；项目模块 v2 的 `diffraction-exposure` 接收加权孔径坐标，生成远场条纹 | 用 Wyman 等 2013 Eq. 4 的 CIE 观察者解析拟合，380–780 nm，5 nm 步长；显示亮度归一化，非测量级颜色。单层、无吸收平行介质模型。衍射为标量远场近似，未实现光刻工艺仿真。 |
| 六种转场 | Shot `transition.type` 支持 `lens-reveal / pixel-relay / collage-panels / diagonal-wedge / soft-push / sheet-turn`，使用已有重叠、全局时轴和阅读留时校验 | 独立机制，不是特定参考的逐像素复刻；`sheet-turn` 是透视转面，不是弯曲纸张。 |
| 镜头后期 | 可选 `shot.finish`：`bloom, halation, radius, channelShift, grain, scanline, seed`。高亮扩散、红色晕光、RGB 横向错层、固定种子颗粒和扫描线可独立启用 | 作者决定哪些需要启用；默认无后期。做的是亮部与通道合成，不是测量级胶片或色散仿真。视频级浏览器实测待执行。 |
| 两倍采样导出 | `render --project PROJECT --out NEW.mp4 --supersample 2`。Remotion 以 2× 内部尺寸绘制，ProRes 4444 10-bit 临时母版，经 Lanczos 降采样到 H.264。 | 交付画幅必须为偶数边和不超 210 万像素；不提升源素材分辨率。沿用代码执行与最终渲染授权门禁。 |
| 原创程序化配乐 | `reference-score --spec examples/reference-score.json --out new.wav`。五个声部类型、48 kHz 双声道、帧到采样账本、SHA-256 | 试听尚需人耳确认。若要驱动画面，按正式 ProjectMusicBinding 绑定真实 WAV 与事件，本命令不自动声称 MusicEventRef 已参与动画。 |
| 前端/样式规范 | `reference-design-notes --input ./DESIGN.md --out new-notes.json` 适用于本地 Markdown 的构图、字体、配色、动效、约束段落。再由导演选择后写正式 StudioDesign，并导出项目自身 DESIGN.md 和 CSS | 引用来源与行号；不执行 SKILL.md 代码，不装主题、字体或外部依赖。复杂品牌页面仍需按设计实现。 |

内置技术台使用纯数据创建：`node scripts/framecode.mjs init --reference-effects --frames 120 --surface knot --project NEW_DIR`；一条 MotionIR 实体拥有 120 帧。换几何可用 `mobius`、`ribbon` 或 `superellipsoid`。源自参考的公式、结构、检查方法都应在试用时通过一个能观察到的事件验证，避免把后台参数存在当作视觉有效。对宽屏和超宽画幅可用 `--width`、`--height`，自动保持画面中心的合适纵横几何；窄屏实拍排版仍需单独设计，不把缩放当作重排。
