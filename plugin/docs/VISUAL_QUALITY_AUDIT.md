# 预演质量检查边界

这套检查借鉴 RuiC Motion Reel 的可取方法：字形度量、亮度校准和逐场预演。它只读取现有 DirectorPlan、MotionIR 和 Remotion 预演成片；不引入 RuiC 的场景模板、随机风格选择或渲染器。

当前检查包括：

- **字形度量**：读取 TypographyMaterialField 已有的真实轮廓墨迹框、字体度量和投影位置，记录画面占比与边框级裁切。没有该能力时明确标记 `NOT_AVAILABLE`。框级结果不能证明最终字形可读，也不能检测所有渲染后的碰撞。
- **亮度校准**：在实际解码的 RGB 帧中记录显示信号亮度分布、相对计划背景色的前景占用，并保留每个采样帧相对计划背景亮度的差值。它不应用统一的“越亮越好”阈值。
- **逐视觉状态预演**：每个 VisualState 取开始、25%、50%、75%、结束和计划阅读窗口的样本；输出可目视检查的状态表，并把所选 Visual Intent Contract 附在 JSON 中。仍需看正常速度的动态预演才能判断节奏、瞬时冲突与阅读。

`node scripts/framecode.mjs director-quality-audit --project <Director workspace> [--candidate 1..4]` 只复查已有候选预演。运行 `director-render` 时也会自动生成检查结果。

印刷材质应保持为独立原语候选：目前没有为这个插件证明具体视觉缺口、性能边界和回归兼容性，因此尚未实现。以后若确需点云或印刷表现，应针对一个可复现的缺口做隔离实验，再决定是否引入。现有四项 Capability、MotionIR 和渲染器不因此改变。

## 内部 Alpha 的导演修订闭环

`director-create` 生成正式 DirectorPlan 和 MotionIR。渲染选中候选的低分辨率 MP4 后，依次运行：

```bash
node scripts/framecode.mjs director-qa-inspect --project <workspace> --candidate 1
node scripts/framecode.mjs director-qa-propose --project <workspace> --candidate 1
node scripts/framecode.mjs director-qa-materialize --project <workspace> --candidate 1
node scripts/framecode.mjs director-qa-render --project <workspace> --candidate 1
# 独立预演会写到 <workspace>/candidate-01-revision-preview.mp4；原计划保持原样。
node scripts/framecode.mjs director-qa-decide --project <workspace> --candidate 1 --action accept
# 或 --action keep / --action ignore --issue ISSUE_ID / --action modify --modified-plan PLAN.json
```

接受或修改前，`DirectorPlan.json` 不变。接受时将此前版本写入 `review/visual-qa/DirectorPlan.before-<hash>.json`，重新编译正式 `film.json` 和 `MotionIR.json`；可通过 `director-qa-restore --history-file <该文件>` 恢复。`keep` 和 `ignore` 只记录决定，不改影片。

`QA_REPORT.json` 的等级分别是 `TECHNICAL_DEFECT`、`INTENT_CONFLICT`、`DIRECTOR_REVIEW_REQUIRED`。当前全帧诊断测量相对背景的占用、亮度和逐帧差分，连同 VisualState 转换窗口、字形真实轮廓框与声明的阅读窗口保留溯源；前景占用不是 OCR，也不能自动证明艺术质量。没有真实且已核准的 MusicTimeline 时，音乐关系记录为 `NOT_AVAILABLE`。

当前可执行修订只覆盖正式计划里的开场状态边界、字形材料阶段时间、空间表面内容显露时间。更复杂的字形可读性、真正的碰撞检测和自主审美选择仍需导演审片，不得将此闭环描述为自主导演验证通过。

## 隔离验证：实片窗口与哈希审片记录

隔离候选新增只读命令；它不修改 DirectorPlan、MotionIR、Remotion 模板或原 MP4：

```bash
node scripts/framecode.mjs director-qa-probe \
  --project <含 film.json 与 DirectorPlan.json 的候选目录> \
  --video <已有预演.mp4> --out <空目录>
node scripts/framecode.mjs director-qa-probe-verify \
  --record <输出目录>/HASHED_REVIEW_LOCATIONS.json
```

命令从真实 MP4 解码完整帧序列，按每个 VisualState 输出 15 帧滑动窗口的画面差分、前景占用和 16×9 占用图变化；记录各状态相对高/低运动窗口与状态交接窗口，并导出对应静帧及短片。每个审片位置含全局帧、秒、视频 SHA-256、DirectorPlan SHA-256、MotionIR SHA-256 和证据文件 SHA-256。复核命令拒绝视频、计划、静帧或短片的事后变更。

对于 TypographyMaterialField，还读取已生成的真实字体轮廓和各 glyph 的墨迹框，计算单字越界、墨迹框相交候选和 16:9／1920×462／1:1／9:16 的原比例画幅压力，并输出轮廓 SVG。此项**只是保持原材质尺度与归一化锚点的投影检查**：正式 Director 编译器当前固定 1920×1080，不能把这些 SVG 称为跨画幅 Remotion 重排结果。墨迹框相交也不是精确路径碰撞；有意裁切与美术层级仍由导演确认。没有字形材料的影片记录 `NOT_APPLICABLE`。

命令只提出审片位置，不执行自动修订，不给艺术质量总分。静止、留白和高运动量都可能是有意的，需结合 Visual Intent Contract 与正常速度的原视频判断。
