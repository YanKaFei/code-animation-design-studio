# DeepSeek Harness (DSH) integration

This repository is not a DSH plugin package. It is a Codex plugin whose **CLI and skills are harness-agnostic** — DeepSeek Harness can drive the same production line with shell access and its own skill loader. This page documents the supported bridge, what was verified, and what is out of scope.

## What works

| Surface | Status |
|---|---|
| `framecode.mjs` CLI (48 commands) driven from DSH's shell | Verified — doctor, smoke tests, project init, 31 review stills, 360-frame MP4 render, reference-video study |
| Skills loaded from `~/.dsh/skills` or `~/.agents/skills` (symlinks supported) | Supported by DSH's skill loader; this repo's `SKILL.md` follows the same frontmatter format |
| Fully local execution (Chrome + ffmpeg, no upload) | Yes |

The project's own analysis run in this repository's README was executed inside DeepSeek Harness with `deepseek-flash`.

## Install

Clone to a stable path first — the skills reference docs inside the repository with relative paths.

```bash
git clone https://github.com/YanKaFei/code-animation-design-studio.git ~/code-animation-design-studio

# DSH skills directory (current profile)
for s in ~/code-animation-design-studio/plugin/skills/code-animation-design-studio*; do
  ln -sfn "$s" ~/.dsh/skills/"$(basename "$s")"
done
```

If your harness reads `~/.agents/skills` instead, use that directory. Remove the symlinks to uninstall; the repository itself is untouched.

## Verify

```bash
node ~/code-animation-design-studio/plugin/scripts/framecode.mjs doctor
node ~/code-animation-design-studio/plugin/scripts/framecode.mjs capabilities
```

`doctor` must report `ffmpegWorks: true`. On macOS: `brew install ffmpeg` (this also provides `ffprobe`, which the QA evidence commands need).

## Use

- Ask for `$code-animation-design-studio`, or the specific sub-skill (`$code-animation-design-studio-camera-language`, `-music-director`, `-remotion-captions`, …).
- Or drive the CLI directly:

```bash
cd ~/code-animation-design-studio/plugin
node scripts/framecode.mjs init --project ~/Films/hello --motion-demo
cd ~/Films/hello && npm ci && cd -
node scripts/framecode.mjs review --project ~/Films/hello
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/draft.mp4
```

## Notes and limits

- **No DSH manifest is shipped.** The Codex manifest (`plugin.json`, `.codex-plugin/plugin.json`) is ignored by DSH; only the skills and CLI are used.
- **Relative doc links.** `SKILL.md` refers to `../../docs/...` inside the repository. Keep the clone at a stable path; agents that resolve symlinks will read the real files.
- **Same platform limits as Codex.** Verified on macOS arm64 with Node ≥ 22 and Google Chrome. No bundled ffmpeg/ffprobe.
- **Same trust model.** Generated project code requires prior human approval; the approval file is a source-bound marker, not a host-verified signature. Final delivery requires a human review record.
- **No MCP server.** DSH tool access is the plain shell; nothing is exposed over a network surface.
