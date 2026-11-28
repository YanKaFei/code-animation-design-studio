# FFmpeg 二进制来源

随用户本地插件打包：imageio-ffmpeg 0.6.0 wheel 中的 ffmpeg-macos-aarch64-v7.1，未经修改。

- 包与构建脚本：https://github.com/imageio/imageio-ffmpeg/tree/v0.6.0
- FFmpeg 7.1 对应源码：https://github.com/FFmpeg/FFmpeg/tree/n7.1
- 发行包：https://pypi.org/project/imageio-ffmpeg/0.6.0/
- GPLv2 文本：LICENSE-FFmpeg-GPLv2.txt；Python wrapper 的 BSD 文本：LICENSE-imageio-ffmpeg。

`ffmpeg -version` 显示 enable-gpl、libx264 等选项。本地个人工作流不会公开发布这个二进制；若再分发，应按构建所含组件保留完整许可与相应源码。
