# Director’s Desk：导演设计与实片审查

保持 `creative-start → VisualConstructionPlan/v2 → creative-route → MotionIR → Remotion`。导演先选需要构造的视觉关系，再确定什么变化能被观众看见。这里新增的是设计约束与实片证据；不会生成计划、评分、修改参数、批准运行或选择作品。

1. 复制 [StudioDesign 例子](../examples/studio-design.json)，把 `planId`、`clock` 改为正式计划的 ID 与全局帧钟。从参考中记录可借鉴的运动原理，以及明确不迁移的外观。为每个事件写主体、初态、实际变换、终态、留白、退回条件和连续帧窗；其中一个是核心事件。排版若负责阅读，写明字体、回退及阅读窗口。声明的颜色对比只用于规划。
2. `node scripts/framecode.mjs studio-design --contract studio-design.json --plan-file plan.json --out design/` 导出 `DESIGN.md`、对应 JSON 和可由前端读取的 `STUDIO_DESIGN.css` 视觉角色变量。可用这份项目级约定指导界面、排版、配色与运动。它不替代既有的设计方案、视觉意图契约或渲染输入。
3. 使用既有工作流生成实际预演，项目模块的审批、独立取帧和终稿门禁保持不变。准备 `StudioReviewSpec/v1`：`design`、`plan`、`planKind`（`DirectorPlan` 或 `VisualConstructionPlan`）、可选 `codeFiles` 与 `configFiles`、以及 `variants`。每个 variant 需要 `id`、`label`、`role`（一条 `primary`，最多三条 `variant`）、`video`（MP4）、`film`（对应实际渲染的 film.json）；对照版还需 `layoutIntent`。可用 `eventRegions: {"event-id": [x0,y0,x1,y1]}` 声明另一画幅自己的区域。路径相对 spec 所在目录或用绝对路径。变体须使用同一全局帧钟和等长内容；计划和 film 的归属会核对。
4. `node scripts/framecode.mjs studio-review --spec studio-review.json --out review/`。依赖 FFmpeg/FFprobe。输出以 `index.html` 开头，保留预演（包括已有音轨）、每段无声短片（网页播放副本从零开始，解码帧与 V4.1 证据逐帧一致）、原片关键帧、区域和哈希证据。整目录可离线移交；用完整原片判断原速和音乐。审片页比较事件内区域像素变化与外部变化；量化是定位线索，静止可能符合意图，高差分不证明因果。画幅报告区分实际送审渲染、同画幅不同版本，以及不同画幅但重排未证实。当 MotionIR 有字形轮廓时，另输出真实字体墨迹边界投影及保守裁切/重叠候选。轮廓投影不能代替真实换画幅渲染；没有字形轮廓时报告不适用，浏览器文字和纹理的真实可读性需要人工确认。
5. 按段保留、修订、接受或退回并导出 JSON；`node scripts/framecode.mjs studio-review-verify --record decisions.json --board review/STUDIO_REVIEW.json` 检查这份反馈是否属于当前预演包，包括已标注视频和证据索引的文件哈希。用于核查制作现场重新修改后的计划、源文件或验证器时，应使用既有 QA evidence verify 或对当前输入重新生成审片包。接受某个片段只是一条人工反馈，不授权执行代码、不选择最终计划、不批准终稿。

输入或渲染改变后保留旧包，另生成新审片包；不要用当前影片覆盖历史证据。候选工作流不会自动下载主题、字体或第三方技能。
