# 代码视频工坊 → 帧码导演 2.0

名称变为“帧码导演 · FrameCode Director”；技术 package name 保持 kinetic-code-studio，版本 2.0.0，原 defaultPrompt 的内容、顺序和类型保留。新增 framecode-video 与 vector-motion。原 one-line-video 转入新主流程；其他四技能保留并增加主引擎路由。

新增 root plugin.json 并与 .codex-plugin/plugin.json 同步，既支持可移植包，又保留 Codex 兼容。没有新增 MCP 服务、外部账户依赖或收费 API。Remotion 本身按上游授权使用。

旧 scripts/video.mjs、runtime/engine.bundle.js、runtime/browser.mjs、plan/audio/camera 和源码 build/test 保留。旧输出不变；已保存的 index.html 是当次内嵌引擎，仍可播放。旧后端限制仍存在，选择它时须告知；新后端不继承这些限制。

迁移内容：`node scripts/framecode.mjs migrate --legacy <plan.json> --out <new-film.json>`。保留文案、每段实际时长、配色与 seed；附 migration.json 警告。旧镜头与字体动作保存到 legacy 字段，但不会自动变成相同画面。想保留原三维镜头须继续旧 renderer；想升级则重新设计对应组件。迁移并非像素级转换器。

原插件是本机 personal marketplace 安装，当前个人账户插件列表为空；因此采用本地源与 Codex plugin CLI 更新，没有创建另一个账户插件。当前会话已加载的技能快照不会因文件更新即时改写：下一条新对话/重新加载后使用新版。安装状态另见交付验证报告。

## 2.0 → 代码动画设计 2.1

当前显示名为「代码动画设计」，身份 kinetic-code-studio 与原 defaultPrompt 保留。新增 code-animation-design 主技能、动态字体/符号场/持续世界组件、score 事件、三维配方路由、参考 study 与最终审片门槛。无需迁移既有 film.json；score 是可选扩展。新制作优先读取新主技能，旧 one-line-video/framecode-video 保留。
