# 内容规格与本地工具

`brief.json` 是 Codex 从用户输入编写的内容，不是固定随机填词。

```json
{
 "topic":"主题名称",
 "prompt":"用户原始一句话",
 "audience":"观众",
 "cta":"有实际意义的下一步",
 "sources":[{"title":"事实来源","url":"https://example.org/source"}],
 "scenes":[
  {"kind":"hero","headline":"短标题","subhead":"可读的补充信息","label":"OPEN / 01","narration":"短旁白","items":["节点一","节点二"],"information":"这一镜新增什么信息"},
  {"kind":"network","headline":"关系","subhead":"先看到过程，再理解结论","label":"CONNECT / 02","narration":"短旁白","items":["入口","关系","结果"],"information":"机制关系"},
  {"kind":"layers","headline":"三个角度","subhead":"区分不同层次","label":"READ / 03","narration":"短旁白","items":["内容","关系","体验"],"information":"总结观察维度"},
  {"kind":"cta","headline":"主题名称","subhead":"邀请继续了解","label":"BEGIN / 04","narration":"有实际意义的下一步","items":["了解更多","开始探索"],"information":"行动邀请"}
 ]
}
```

要求 4–10 个场景；最后一个是 cta。标题 ≤28 字，说明 ≤64 字，节点 2–6 个且各 ≤14 字；24 秒通常采用六场，每场约 4 秒，旁白优先 ≤26 个汉字以留出停顿。较长说明应拆镜或增加时长。视觉结论应由画面行为证明。

## 常用命令

- `create --spec FILE --out DIR`：内容、声音、预览、MP4 全流程。
- `plan --spec FILE --out DIR`：只生成计划，适合先调编排。
- `render --out DIR --samples 12`：渲染已有预览代码和声音，不更改已存 seed。
- `preview --out DIR --port 5490`：启动本地交互预览服务。
- `--prompt TEXT`：快速基线；拉康例子有已编写的主题内容，其他主题会落到通用基线，正式制作应走 Codex 编写的 spec。

每次 create 生成新的 seed；同 seed、同内容、同引擎版本可复现编排。输出含 `brief.json`、`plan.json`、`video.mp4`、`index.html`、`music.wav`、`narration.wav`、`soundtrack.wav`、`captions.json/srt`、关键帧和检查报告。

运行要求 Node.js 24+、Chrome/Chromium、FFmpeg。当前包自带 macOS ARM64 FFmpeg 和浏览器引擎 bundle；其他系统可设置 `KINETIC_FFMPEG`、`KINETIC_CHROME`。Mac 中文语音调用系统 Tingting。无需 npm install 即可使用已经编译的后端。

## 继续编程

复制插件到可写工作区，不直接修改已安装版本缓存。`runtime/browser.mjs` 是 Three.js 场景、相机、界面和字体的源文件；`runtime/plan.mjs` 是内容与随机规则；`runtime/audio.mjs` 是音频与字幕；`runtime/render.mjs` 是纯时间渲染与编码。

安装工作副本的开发依赖后执行 `npm run build`，再运行工作副本的脚本。源包 `package.json` 固定 Three.js 与 Rolldown 版本；最终 bundle 离线可用。使用已经存在的依赖时核对兼容性，避免无理由换框架。
