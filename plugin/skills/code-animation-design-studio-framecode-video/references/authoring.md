# 工程契约与编排

film.version=2；title、seed、fps、width、height、bpm、palette 必需。画幅不做自动覆盖，宽高为偶数；横竖方形都由真实组件布局验证。palette 含 background/ink/accent/muted 四个 #RRGGBB。audio/captions 仅用 public 下相对路径。

每镜：id（唯一）、component（React 注册名）、durationFrames、holdFrames、information（新增事实/关系）、action（可见变化）、handoff（下一镜的连接）、narration（可选）、transition、props。transition.type=cut/wipe/fade/push/iris/zoom；cut.frames=0，其他 >0。第一个镜头 cut。下一镜的过渡帧从前镜结尾重叠，总片长是所有 durationFrames 之和减各 transition.frames。切换不影响各镜的本地 useCurrentFrame。复杂共享元素转场在持续世界/专属组件中设计，不能将基础iris混称为字腔穿越。

holdFrames 是设计预算与验证约束，不会魔法般冻结任意自定义组件。编写组件时必须让主动作在阅读窗之前落定；背景循环可以继续，但不能妨碍阅读。若需 J/L cut，另写独立 Audio Sequence，不受镜头边界强制裁切。当前默认配音在各镜清晰窗口内，不包含自动跨镜语音桥。

模板组件：Title=符号牵动文字遮罩；CodeProof=代码片段与同帧矢量运动；Vector=SMIL 数值改写；Timeline=不等宽时间段；Diagram=节点关系；Space=真实 ThreeCanvas 几何与相机。它们是插件演示素材。产品有界面操作、科学有过程与因果、课程有前后认识变化：按内容新写组件并注册。

@remotion/three + @react-three/fiber 实际加载；用当前帧计算 camera.position/lookAt 和 geometry。禁止 useFrame 的 delta 累加与浏览器时钟。模型/纹理等素材用 staticFile 或导入，并等待资源。字体打包Archivo、IBM Plex Mono和ZCOOL QingKe HuangYou中文显示字体，附OFL；新动效例子实际加载。旧组件保留平台字体回退，其他平台仍须检查字形与布局。

录音已有时设置 film.audio='audio/voice.wav'；将对应 Caption[] 放 public/captions.json。字幕显示器当前整句显示。词级字幕需导入真实转写/对齐结果再编写显示器。新配音生成会替换 film.audio/captions，不能在未知情况下覆盖用户混音。

npm ci + npm run typecheck。依赖锁定 Remotion 4.0.532，使用 renderer/bundler/cli/player/three/transitions/captions/paths。同版本不表示模板已演示每个包的全部功能：当前过渡与句级显示为轻量自写组件，paths/player 可供继续扩展。

预览：npm run studio；生产：插件 framecode CLI。直接 npm run render 是 Remotion 标准入口，它不会自动执行插件审片与交付检查。每条作品保存源代码、film、依赖 lock、声音、视觉来源；不要只保存 plan 丢失实际组件。
