---
name: code-animation-design-studio-kinetic-ui
description: 为代码宣传视频扩充信息界面、字幕、趣味字体与 UI 动效，按内容选择图形结构，保持可读性、字形质量、空间关系与节奏同步。
---

# 信息界面与字体

## 代码动画设计 2.1 路由

默认修改作品工程 src/components 与 registry.tsx；React/SVG/HTML 是主界面层，ThreeCanvas 按内容选用。新 KineticText 有真实逐glyph运动，SymbolField支持字符纹理，MotionDesign演示连续世界。阅读 code-animation-design/references/motion-authoring.md；旧 runtime/browser.mjs 与 scripts/build.mjs 仅用于旧 Three.js 后端。句级 Caption JSON 由 Film.tsx 显示，不做未经对齐的逐字准确性承诺。


先读 [design-rules.md](references/design-rules.md)，再改制作工程。以信息结构决定 UI：关系用节点与边，路径用路线与经过，比较用成对主体，分层用不同深度，CTA 用稳定阅读构图。不能所有主题都只换六张标题卡。

旧后端的 runtime/browser.mjs 包含 Three.js UI 面板与 Canvas 字幕；只有旧作品重导出才走其source-code快照/build。新作在Remotion工程直接编辑。稳定字幕与可参与世界运动的主视觉字分层安排，按最终落定帧检查可读性。

1. 查看主题、品牌、受众、观看设备；检索本机视觉库 2–4 个候选，说明配色/构图选择。
2. 主标题、说明、世界对象标签、旁白字幕各有独立层级。中文字体使用真实支持中文的字体；Archivo 负责拉丁标签。扩充中文字体必须先检查本机与许可，不能假定英文字体能画汉字。
3. 选择文字动作：逐字错峰、遮罩揭示、描边到填色、字距收拢、打字、短促节奏脉冲。相邻段落不重复主效果，脉冲仅放一个高潮位置。运动之后文字保持完整可读。
4. 字幕以真实语音句段时间对齐。当前逐字填色是估算；需要精确词/字级同步时接入可运行的对齐器并检查实际音频，不能把线性进度宣称为识别结果。
5. 用关键帧与整段播放复核裁切、遮挡、字号、闪烁和读完所需时间。避免跨景保留不相关字幕；场景对比优先改变表达结构，再调整装饰。

需要字幕导入/转写时读取本插件 remotion-captions。原生引擎输出同结构 captions.json 与 SRT，不要求切换为 Remotion。
