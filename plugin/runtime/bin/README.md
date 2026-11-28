# Runtime binaries

The macOS arm64 FFmpeg binary (`ffmpeg-macos-arm64`, ~47 MB, FFmpeg 7.1 with GPL components) is **not committed to this repository**. It is excluded for two reasons:

1. license — redistributing a GPL build requires source/offer obligations the project does not want to take on here;
2. repository size — the binary is larger than all source together.

## Install ffmpeg

```bash
brew install ffmpeg        # provides ffmpeg and ffprobe
```

Then verify:

```bash
node ../../scripts/framecode.mjs doctor
```

`doctor` reports `ffmpegWorks: true`, and the CLI falls back to `ffmpeg` on `PATH` when no bundled binary exists.

`ffprobe` is required by the QA evidence commands (`qa-evidence`, `studio-review`, `director-qa-probe`). Homebrew installs both; a minimal imageio-ffmpeg wheel does **not** include `ffprobe`.

## Custom builds

Point the toolchain at any ffmpeg binary:

```bash
export KINETIC_FFMPEG=/opt/homebrew/bin/ffmpeg
```

The QA commands look for `ffprobe` next to that binary first, then on `PATH`.
