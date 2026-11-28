# Unified Internal Alpha · 创作工作流

本候选通过 Codex Skill 编排创作。CLI 负责校验、编译与渲染；创意推理和新项目代码由 Codex Agent 完成，导演保留方案选择与最终渲染决定。它不是无人值守的自动导演。

## 用户入口

用户用自然语言描述主题、时长、画幅、视觉目标、声音和可选参考。Codex 先提交多个**视觉建构**方案，说明源结构、目标结构、材料连续性、运动因果、预期可见证据及技术限制。导演可以选择、修改、否决方案。不要用 Capability 名称或风格随机卡充当创意方案。

## 正式路径

1. `node scripts/framecode.mjs creative-start --brief-file BRIEF.txt --project EMPTY_DIR`。产生 Brief 哈希和 Codex 的下一步任务。
2. Codex 编写 `VISUAL_CONSTRUCTION_PLAN.json`（v2），再运行 `creative-route --project DIR --plan-file PLAN.json --mode auto|fast|custom|hybrid`。AUTO 必须先分析所需机制；关键机制不在已核实能力范围时，返回缺口而非偷偷套旧 Grammar。`creative-route` 不运行项目代码。
3. 导演审查建构计划和路由。FAST：Codex 从计划编写 `DirectorPlan.json`，每项机制注明其 VisualState 或 Transition 与可见证据；运行 `creative-compile-director --project DIR --plan-file DirectorPlan.json`。它检查计划哈希、能力集合、机制落点，使用原 Director 编译器生成 `MotionIR.json`。若生成画面不符合计划，需修订计划或退出 FAST，不可把文本溯源当作视觉证明。
4. CUSTOM CODE / HYBRID：运行 `creative-scaffold --project DIR`。Codex 在隔离项目写 `EXECUTABLE_CONSTRUCTION_PLAN.json`（现有 v1 模块执行格式，必须绑定 v2 计划）、`PROJECT_MODULE_CONTRACT.json` 与 `remotion/src/project-module/runtime.ts`。执行 `authoring-validate --project DIR` 做静态检查并编译 MotionIR；此时**不得**执行新模块。多个项目级新机制通过一个模块内的全局帧阶段表组合；HYBRID 的已验证耦合仅为 StructuredInformationField 与一个项目模块。
5. 如果要运行新项目代码，先冻结包含源码、依赖、精确命令、权限和输出的 Execution Manifest，取得该 manifest 的**事前用户批准**，复核哈希后才可 `authoring-approve`、`authoring-validate --execute` 或浏览器渲染。CLI 的 approval 文件只是来源绑定标记，不能证明宿主身份或替代聊天/宿主的真实批准。修改源码或执行范围使原批准失效。
6. 使用正式 `render --scale 0.5` 生成低分辨率动态预演。对实际 MP4 运行 `director-qa-probe` 或 `qa-evidence`，记录视频哈希、时间码、短片、意图与检查器适用性。项目模块还可用 `authoring-audit`。导演在正常速度下审片。
7. 导演选择 ACCEPT / REVISE / REJECT / KEEP ORIGINAL。FAST 的正式 `director-qa-*` 支持 DirectorPlan 修订与恢复；项目模块需保留原文件、计划、代码哈希及新版本，再重新走授权。最终高清渲染必须由导演确认。

## 当前边界

- 旧 `director-create` 与 `authoring-create` 是兼容入口：它们自身仍基于有界文本解析或关键词预检，不能冒称通过 VisualConstructionPlan 的 AUTO 路由。新主题默认从 `creative-start` 开始。
- FAST 的 DirectorPlan 与 v2 计划有静态溯源和能力覆盖校验，但 CLI 不能自动证明最终视觉隐喻成立。必须看运动预演。
- HYBRID 不是任意四能力加任意代码的通用合成器。当前运行时只支持一个项目模块与 StructuredInformationField 的同钟、同场布局耦合；其余组合报告接口缺口。
- 正式插件不生成 AI 源码；Codex Agent 在 Skill 流程中生成项目代码。静态扫描与 VM 不构成操作系统沙箱。
- V4.1 QA 的视频证据、意图解释、检测器结论有分别失效规则；QA 不给统一艺术分数。
- 已归档的邻接接力是实验性 supporting primitive，未进入 CapabilityRegistry，不能作为主导作品机制默认选项。
