# 从制作机制到可执行时间

`film.score` 可选；原film与旧后端继续兼容。动态开场或主视觉字片建议定义它。所有frame是整条影片的绝对帧；示例 MotionDesign 为一镜连续世界，score直接覆盖全片。多镜专属组件使用 `localFrame + shot.from` 读取全局事件，不要把全局cue当本地帧。

```json
{"events":[{"id":"type","start":123,"peak":145,"end":185,"sound":"hit","purpose":"字形回弹形成信息焦点"}],"camera":[{"frame":0,"x":0,"y":0,"scale":1,"roll":0},{"frame":359,"x":0,"y":0,"scale":1,"roll":0}]}
```

事件满足 start≤peak≤end，不能超出影片。camera为二维世界观察窗的平移、等比缩放和角度，并非三维position/FOV。`cameraState` 与 glyphState 纯函数取样，音频按peak合成，review按同一事件抽帧。换fps时所有事件/镜头帧也按同一比例换算。

组件责任：

1. **KineticText** 按glyph求值。effect选择assemble/elastic/split/scatter/ribbon/scramble，outline添加描边到填色。文字落定返回正常scale与完整字符。宽度按字种预估，再以最终字体实帧检查；不宣称自动完成所有混合字体度量。
2. **SymbolField** 行节点不按时间增删。重复字符/少量变化可生成密度，同时保持性能。主视觉字出现时降低背景密度与亮度，不能让字符噪声淹没信息。
3. **MotionDesign** 是示范编排，不是通用主题分类。复制机制时把事件ID、几何、信息和内容重新设计；不要每个主题都套同一圈、同一标题、同一词云。
4. **Space** 通过 `props.cameraRecipe` 读取locked/dolly/zoom/dolly-zoom/truck/orbit/crane/handoff/chase/flyby/freeze/match-cut。动作时长使用durationFrames-holdFrames；cameraRecipe不自动生成需要的遮挡物/场景拓扑。构图与几何仍要验证。
5. **转场** 支持cut/wipe/fade/push/iris/zoom；这是基础整层转场。真正共享元素或字腔穿越要在持续世界/专属组件中实现，不能将iris圆罩冒称字腔穿越。

字体：打包Latin Archivo与IBM Plex Mono Bold、中文ZCOOL QingKe HuangYou Regular，均附许可证。中文显示字体只有一个真实字重，700是浏览器可合成粗体；逐字非均匀缩放是glyph几何，不宣称variable font轴变化。换字体后必须检查字宽、字腔mask锚点、笔画质量与最终可读性。

路径变形：使用已锁定的 `@remotion/paths` interpolatePath。示范从自写星形到自写箭头；它是图形路径morph，不是中文字体outline morph。需要真实glyph outline时先取得授权字体、提取并规范化路径，再检验字形语义与可读终点。

声音：tick/hit/rise/release由同一事件决定，器乐与音效是程序合成基础编曲。片中的原声只用于经授权的分析，不自动复制原音乐。软件可验证位置、长度和峰值，音色体验与主观同步要实际听审。

审片：至少查看动作开始、peak、peak后0.12s和end，再原速播放。fastest运动点若与peak不同，要添加实际探针。字符稳定、重复seek通过只能证明实现可靠，不能证明创意达标。默认hold只是预算；自写组件仍负责把动作落在阅读窗之前。

## Phase 1 MotionIR / timing contract

全片score读取使用 `scoreCameraAt(localToGlobalFrame(localFrame(useCurrentFrame()),shot),film.score)`；全片cue通过 `scoreCueLocalFrame` 转局部。fallback必须明确是LocalFrame。不要直接把Sequence局部帧传给全片cameraState。

`film.motionIR` v1现已通过compiler驱动screen circle的property tracks和共享层；原film v2仍兼容。两镜共享圆由Film外层SharedElementLayer唯一持有，不在两镜各创建一份。仅circle→larger portal获本轮验证；不是任意glyph/path/3D morph。规范见 `docs/architecture/TIME_MODEL.md`、`MOTION_IR_V1.md`、`SHARED_ELEMENT.md`；验证输入为 `templates/remotion/film.ir.json`。
