# 独立试用：音乐绑定与导演审片

本包的主技能是 `$code-animation-design-studio`。从 `creative-start → VisualConstructionPlan/v2 → creative-route` 开始；FAST 仍走 DirectorPlan，CUSTOM / HYBRID 仍走项目模块。预演使用同一 MotionIR 与 Remotion，导演确认后才能进入最终渲染。不会自动选择通过，也不会用风格牌替代构造设计。

对已有视频先用 `qa-evidence` 建立证据，再运行 `qa-evidence-review --record <HASHED_REVIEW_EVIDENCE.json> --intent-contract <contract.json>`。为导演列出原片、区域、准确帧号、窗口短片与原定意图。角色为 director 判断，输出 `HUMAN_REVIEW_REQUIRED`。媒体失效或无法重验时不提供缩略图及短片链接；如仅意图或检测器失效，已核验的媒体事实仍可以查看，原诊断不得当作当前结论。该入口不生成新视频或新增视觉指标。

## `ProjectMusicBinding/v1`

仅限 CUSTOM / HYBRID 的**已存在 PCM WAV 片段**。在 `EXECUTABLE_CONSTRUCTION_PLAN.json` 的 `projectModuleSpec.musicBinding` 中使用：

- `schema`: `ProjectMusicBinding/v1`
- `audioAsset`: `remotion/public/` 中的 `.wav` 文件名，不接收外部路径、URL 或符号链接；`audioAssetSha256` 为这个实际片段的 SHA-256。
- `sourceId`、`sourceSha256`：上游完整音频的来源 ID 与已记录 SHA-256，属于项目方声明，编译时不读取项目外音源。
- `clipOriginFrame`、`clipEndFrameExclusive`、`fps`、`bpm`：源音频的全局帧窗口、帧率、拍速；窗口长度必须与作品帧数一致，WAV 样本数必须匹配。
- `cues[]`：`id`、`sourceGlobalFrame`、`localFrame`（源全局帧减片段起点）、`endLocalFrame`（包含式）、`sound`（hit/rise/tick/release）、`targetParameter`、`visualEvent`。

正式 `authoring-validate` 会把伴音及 Cue 直接写入生成的 film 和拥有该项目模块的 MotionIR construction event。模块继续从 `spec.musicBinding.cues` 求值；参数名只是绑定声明，仍需 Cue 位移反事实证明模块确实使用它。重复静态校验不需要修改生成的 `film.json`。编译不会分析音频节拍、合成音乐或把 Cue 的声明当作听感事实。旧计划中的自定义参数不自动转为新契约。

批准仍以确切的源码、输入、命令和输出范围为准。执行前重新编译比对已批准 film，并核对音频片段字节。CLI marker 只能核对内容，不能证明真实用户身份；它不是宿主隔离。如宿主无法提供合适的执行限制和事前同意，停在静态校验。不要用预演质量检查替代这些门禁。
