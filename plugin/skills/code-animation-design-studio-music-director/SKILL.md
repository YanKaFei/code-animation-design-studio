---
name: code-animation-design-studio-music-director
description: 为代码视频编排音乐、旁白、音效、节奏和字幕时间，使用程序合成或用户授权的音乐工具，交付真实声音文件与可复现编曲。
---

# 代码配乐与节奏

## 帧码导演 2.0 路由

2.0 新后端使用 scripts/framecode.mjs audio --project <project>，输出到工程 public/ 的 music/narration/soundtrack.wav，以及 Caption JSON/SRT。先实际测量语音；长于清晰窗口立即要求缩文案或扩帧数，不自动加速。用户已有混音可配置 film.audio，先保护原音轨。旧 runtime/audio.mjs 的自动 atempo 只保留兼容，不是新默认。


读取 [music-rules.md](references/music-rules.md)。先写每段的信息与情绪，再安排低音、节奏、旋律、和弦、动作音效和留白。插件原生 `runtime/audio.mjs` 可生成完整双声道配乐和中文系统旁白，不需要外部音乐服务。

同一 seed 保留音高、motif、节奏密度与声像；新 seed 可以改变编曲。只按音乐事件给动作选触发点，不能每拍都换镜头。

1. 明确主导：观众在听解释、看路径，还是感受高潮？旁白出现时配乐 duck，空间冲击处用短促音效，阅读停顿减少节奏。
2. 从 brief 中生成真实旁白，测量每句声音长度；过长则缩短文案或有限时间压缩，不能切断半句。语音不可用时明确状态并保留字幕。
3. 原生后端是程序化器乐合成 + macOS Tingting 语音，不能称为外部模型生成的歌曲。要人声唱歌/特定商业曲风，优先调用用户已安装且可用的音乐插件，按其真实能力与授权执行。
4. 输出 music.wav、narration.wav、soundtrack.wav、captions.json、captions.srt。峰值限制和编码响度处理后，再检查成片真实音频；处理目标不等于测量结果。
5. 导出后的播放以声音时间为主时钟。相机和字幕采用同一绝对时间，seek 后重算状态。最终交付音频文件，不只交文字音乐提示词。
