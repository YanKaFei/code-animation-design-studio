# 本机艺术审美知识库

用户指定的优先来源：`~/Desktop/知识（能指）库/art-aesthetic-vault/`。先检查是否存在；存在时，从 `.repo/` 调用 `python3 artvault.py`。它的镜头卡独立于视觉风格层。

```bash
cd ~/Desktop/"知识（能指）库"/art-aesthetic-vault/.repo
python3 artvault.py shots search "空间 穿越 跟踪" --json
python3 artvault.py shots show space-camera-moves --json
python3 artvault.py search "现代主义 排版 克制" --semantic --json
python3 artvault.py film search "空间 叙事" --json
```

找 2–4 个相关候选后按需取 show/layers/palette。只有需要图像提示词时才 compose；不要把镜头卡塞进风格层，也不要将人工电影卡解读称为逐帧测量。已使用的镜头候选包含 space-camera-moves、tension-camera-moves、type-rhythm-sync；它们是调校参考，成片仍需真实观看和代码检查。

完整指南：`~/Desktop/知识（能指）库/art-aesthetic-vault/00-guides/AI 调用指南.md`。库缺失时使用本插件的来源与规则，并明确本轮未调用本机库。
