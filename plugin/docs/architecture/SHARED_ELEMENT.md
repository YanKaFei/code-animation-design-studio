# SHARED ELEMENT — Phase 1

IMPLEMENTED：一个persistent screen-space circle跨两个shot，circle→larger portal。没有实现任意glyph/geometry morph。

SharedElementSpec包含id/entityId、fromShotId/toShotId、全片startFrame/endFrame、from/to VisualState、fromRole=circle、toRole=portal、easing。

VisualState包含x/y position、uniform scale、rotation(度)、opacity、radius(size/shape参数)、strokeWidth、color。颜色仅固定hex，不插值。几何仅圆；rotation对圆本身无外观差异，但会旋转圈内内容。role在bridge start切到portal，外轮廓持续保留，内容由clipPath进入圆内。

生命周期：

1. compile校验entity存在、persistent、相邻shots及端点、状态、通道ownership。
2. Film在所有Sequences之后挂一个SharedElementLayer；它是entity唯一绘制owner，两个IRScene不各自绘制圆。
3. entity初始态在第一个声明shot开始出现；局部pulse/move经compiler转为全片track。
4. bridge所有变化属性沿同一个easing，从from到to；source/destination局部帧明确计算。恒定属性也校验桥接端点状态，事件可以独立驱动其他合法通道。
5. entity到最后声明shot的end排他结束；bridge结束不会销毁/重建entity，to状态保留。

身份依据是同一个entity ID、唯一全片owner和纯状态轨迹，不是仅凭两个圆看起来相似。SVG data-entity-id在同一个keyed group中持有outline及portal内容，circle mask属于clip定义，不是第二个可见实体。fixture的圆未fade-out/fade-in。

证明片：240frames@30fps；A[0,120)，B[120,240)；bridge[90,170]。A local30–60 pulse、60–90 move；全片90–170移动/放大，B局部30即全片150触发cue。debug含source/destination local与clamped progress；边界120时sourceLocal120/destLocal0均明示。

PARTIAL：portal显示专用网格/标签内容，暂不自动捕获任意shot render texture；没有深度、复杂遮挡、layer注册、多bridge链、色彩morph、2D↔3D交接。支持多个声明circle不代表已通过复杂多实体视觉验收，本轮仅验收hero-circle。

PLANNED：真正world/screen projection、glyph孔洞适配、任意scene surface/mesh交接。不能用本轮圆桥接宣称这些已完成。

坐标约定：本阶段 `space: screen` 指2D影片像素画布坐标；最终屏幕bounds仍经全片score的2D相机变换，不是固定HUD坐标。没有实现world/projected空间。
