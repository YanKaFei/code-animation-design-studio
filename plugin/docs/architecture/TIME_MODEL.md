# TIME MODEL — Phase 1 IMPLEMENTED

Film time → explicit GlobalFrame → resolved shot [from,end) → explicit LocalFrame.

时间模型复用既有 resolveTimeline，不新建第二个镜头调度器。from 是镜头全片起点，end = from + durationFrames 为排他结束。转场重叠仍从后一镜 transition.frames 扣除；重叠期间两镜各自拥有合法局部帧。

实现：templates/remotion/src/lib/time-model.mjs；time-model.d.mts 提供带 space 判别字段的 TypeScript wrappers。

```ts
globalToLocalFrame(globalFrame(150), {from:120,durationFrames:120}) // local30
localToGlobalFrame(localFrame(30), {from:120,durationFrames:120}) // global150
globalFrameToSeconds(globalFrame(150),30) // seconds5
secondsToGlobalFrame(seconds(5),30) // global150
shotStartGlobalFrame(shot) // global120
shotEndGlobalFrame(shot) // global240, exclusive
```

转换不猜测空间，拒绝裸数字、错误 space、非有限数、未 resolve 的 shot、非正 fps。转换不做范围夹紧；负 local 用来明确表达镜头尚未开始，桥接可同时采样前后镜。seconds → frame 采用 Math.round(seconds*fps)，一般量化误差不超过半帧；不是音乐检测或采样率分析。镜头 progress 用 local/(durationFrames-1) 夹到0..1。

- IMPLEMENTED：音乐生成/SFX、film.score、QA probes 使用全片帧；scoreCameraAt 只接受 GlobalFrame。
- IMPLEMENTED：MotionDesign 在 Sequence 内取得局部帧后，用 shot.from 还原全片相机时间；scoreCueLocalFrame 将全片 peak 转局部。缺少 cue 时必须显式传 fallbackLocal；原30fps示例内部标尺保留。
- IMPLEMENTED：Shared Element 在 Sequence 外采样 GlobalFrame；debug同时列出source/destination local frame与progress。
- PARTIAL：cameraState/track/phase 等既有数值数学函数保留兼容；不自行转换空间。新的编排边界必须走wrapper API，不能把legacy cameraState(local, film.score.camera)当全片求值。
- PLANNED：MusicMap、sample↔frame/PTS↔frame、tempo变化、歌词时刻接入。此轮没有实现。

原声轨仍由现有 makeSound 按 score peak/fps 放置。fixture的 global-hit150 = 5s = Shot B local30；QA同一帧取样。没有替换音频合成器。
