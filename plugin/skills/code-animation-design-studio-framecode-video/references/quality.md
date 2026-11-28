# 成片检查

先 `review`，查看 technical-review.json 对应关键帧，再播放整条视频。重点看：

- 每段是否改变了观众的认识，是否存在只换标题的段落；真实数据与示意信息有没有清楚标记。
- 运动起点、峰值、交接、落定；相机/形状必须说明关系，文字与字幕落定时应完整。holdFrames 预算不代替观看。
- 横屏、竖屏和方形分别看代表帧；长中文/英文标题、代码行、节点数量改变都可能导致溢出。
- 第一帧/末帧是否符合有意设计；转场中间是否泄漏上一镜文字；字幕与不同景别是否争抢位置。
- 重复取帧证明选定探针的复现，不代表所有帧、设备和 GPU 的像素都相同。
- 用 FFmpeg 对最终 MP4 检查解码、实际时长、峰值/响度；源码音轨统计不是 AAC 成片的统计。实际听音才能判断音乐质量与同步体验。

审片记录至少包含 status（passed/needs-fix/limited）、filmSha256、sourceSha256、viewedFrames、playbackReviewed、audioListened、issues、limitations。两个 hash 从 technical-review.json 原样复制。只有当前源和当前 film 匹配且 status=passed，render 报告才显示 passed；否则 pending/stale。status=passed 必须来自真实检查，不得仅凭自动测试填写。

2.1增加score动作探针与软件渲染：有score时必须实际看过全部peak，另外看start/peak后/end；最快点不等于peak时另补。render --final 会验证当前hash、完整播放标志、存在声音时听审标志、峰值帧覆盖以及issues为空。普通render仍能导出技术草稿。布尔值不是审美事实，不能为了过关伪造记录。

如声音收听或完整视频观看无法完成，status=limited 并交付已检范围，不把 limited 写成全项通过。已有视频不能覆盖：用新的 --out；重新审片会更新同一 review 目录，之前检查记录按版本保存到作品 work/history。

GL选择：纯平面默认swiftshader；内置Space默认angle。自写WebGL/Three组件请显式传 `--gl angle`，无GPU环境可试 `--gl swangle`，按实机验证结果选择。软件模式也不自动保证所有平台逐像素一致。复现检查失败应保留证据并查原因，不能伪填passed。
