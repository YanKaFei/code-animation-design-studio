# 代码动画设计 2.1 · 本机升级记录

2026-10-04，显示名从「帧码导演 · FrameCode Director」改为「代码动画设计」，内部身份保留 kinetic-code-studio。2.0 的原 defaultPrompt 三条逐字保留，既有入口与旧后端继续兼容。

问题：旧流程虽包含相机、矢量、字幕技能，但新模板默认仍是卡片、简单进入和有限相机；检查落定帧容易漏掉动作质量。大量参考文档不能替代可运行的动效模块。

本次把参考机制落成代码：字形逐字变换、字符纹理、持续世界接力、图形路径 morph、文字 mask、二维镜头关键帧、三维相机配方实际路由与音画共同事件。增加参考解码/抽帧命令，以及动作峰值和最终交付审片门槛。

本机验证范围：原 120 个兼容计划通过；Node 14 个契约测试通过；新示范 TypeScript 检查通过；原参考全片解码与 study 命令通过；12 秒示范的 31 个审片请求渲染成功，54/145/202 动作峰值及 180 帧重复 seek 像素一致。12 种三维配方经过数值/确定性测试，未声称逐种完成视觉和遮挡验收。

限制：软件渲染的性能可能低于 GPU；符号场成字使用文字 mask，未实现所有中文 glyph outline 的连续变形；3D 镜头仍需作者设计空间；音轨只做程序编排与数值校验，没有主观听审，示范不被标为完成声音审美验收的商业成片。参考原作者的软件与音轨拍点未知。

研究依据：

- 用户本地参考视频的全片取样，观察与推断分开记录在参考机制案例。
- [Remotion 路径插值文档](https://www.remotion.dev/docs/paths/interpolate-path)：原创星形到箭头的 SVG 路径插值。
- [Remotion paths 文档](https://www.remotion.dev/docs/paths)：路径工具边界；不冒称自动中文轮廓变形。
- 本机 art-aesthetic-vault 的 digital-art 风格层与 neo-geo 网格构图层；镜头配方独立使用。来源见 motion-visual-sources.json。

新示范没有复制参考视频帧、原品牌与原音轨。模板与打包包含许可证，node_modules 由作品工程安装。

渲染模式修正：本机 swiftshader 能稳定渲染 SVG/HTML，但三维 WebGL 创建失败，因此内置 Space 使用 angle；自写三维可显式 --gl angle/swangle。官方依据：[Remotion GL 文档](https://www.remotion.dev/docs/gl-options)。平面软件与三维 GPU 的复现能力分别记录，不混为同一验证结论。

三维实际接入验证：locked/truck/flyby 各渲染 0、48、96 帧并查看九帧分组图，确认主体移动、横移角度变化和掠过回望实际出现。其余九种只完成数值/确定性验证。
