# 项目级代码工作台

从 Skill `$code-animation-design-studio` 开始。陌生创意先做 VisualConstructionPlan，再由 Router 选择 FAST、CUSTOM 或 HYBRID。一个隔离项目保留一个 `runtime.ts`、一个渲染入口；在文件内部用纯函数分隔算法。无需把每个创意机制变成全局 Capability，也不要直接更改插件自身的 Remotion 模板。

## 多个机制共享一套运动

`EXECUTABLE_CONSTRUCTION_PLAN.json` 可声明 `constructionPhases`。每项用 Router 中的机制 ID、全局开始/结束帧（两端都包含）、`linear` 或 `smooth`、前置机制 ID 列表 `after`。必须覆盖所有项目级机制；有依赖的后一阶段最早可在前一阶段结束帧启动。独立阶段可以重叠。上一段完成后可继续用它的进度 1 来保留变换；不能用每帧缓存替代确定性求值。这些时间窗由项目自己的 MotionIR construction event 所有。HYBRID 仍仅支持既有 StructuredInformationField 的场耦合。

`evaluate(spec, globalFrame, context: ProjectMotionContext)` 可读 `context.phases[id]` 的状态、进度与帧窗，以及 `musicBindings`。MotionIR 的阶段声明只提供数据，实际视觉算法需明确使用这些输入。动画坐标来自 `width`/`height` 和自己的布局约束；项目需逐画幅验证，几何投影不等同于响应式重排。

## TypeScript 和 SVG

在模块合约中用 `primitiveVersion: 2` 并声明 `outputPrimitives`，可用 line、path、circle、text、rect、ellipse、polyline、polygon。选用填充 path、原生点列、多边形和稳定整数 layer；layer 越大，在项目自己的图元组里越靠前。场覆盖关系仍由 HYBRID 渲染器管理。各图元必须有唯一 ID；HYBRID 必须返回与输入完全匹配的 glyph IDs 和有限坐标。v1 旧图元语义保留。

带阶段或 v2 图元的模块必须通过 strict TypeScript 检查（无需导入的类型见模板 `src/project-module/contract.d.ts`）。推荐显式写 `ProjectMotionResult` 返回类型。不执行项目即可得到语法、类型及编译错误。实际运行前仍需对精确源码、资产、依赖与命令取得事前授权。VM 取帧逐帧限时、不传宿主函数、重复检查多个非连续帧；这只用于诊断，不能替代操作系统隔离或真实画面审片。没有权限时只做静态验证。

### 局部印刷材料 `ink-screen`

在原有 `primitiveVersion: 2` 的项目模块合同内声明 `ink-screen` 再输出。绑定稳定 `id`、`x`、`y`、`width`、`height`，可声明 `paper`。`plates` 为 1–4 个印色数据对象，每个包含稳定 `id`、十六进制 `ink`、`coverage`（0–1）、`pitch`（画布像素）、`angle`（度）、`offsetX`/`offsetY`、`opacity`。可随全局帧改变 coverage 或对位；不改变其它几何身份。共享 SVG 渲染器把每个印色层绘制为一个裁在局部矩形内的复合路径，用正片叠底显示套印。细密网格有每帧 4500 个候选格点的保守上限；超过时应缩小处理区域或降低线数，而不是静默丢弃材料。它适合指定区域的网点、套色漂移和叠印，不做照片分色、物理制版或点云模拟。批准、验证、渲染仍走原工作流。
