<div align="center">
  <img src="assets/banner.svg" alt="Code Animation Design Studio" width="100%">
</div>

<h1 align="center">Code Animation Design Studio</h1>

<p align="center" data-ecosystem-nav="1"><sub><b>Visual Ecosystem Matrix</b> · <a href="https://github.com/YanKaFei/Costume-Director-Vault-Starter">Costume</a> · <a href="https://github.com/YanKaFei/art-aesthetic-vault-2.0">Art</a> · <a href="https://github.com/YanKaFei/ascii-cinema-engine">ASCII Cinema</a> · <a href="https://github.com/YanKaFei/ascii-h3-director">ASCII H3</a> · <a href="https://github.com/YanKaFei/2d-limited-mv-studio">2D MV</a> · <a href="https://github.com/YanKaFei/virtual-heroine-atlas">Virtual Heroine</a> · <a href="https://github.com/YanKaFei/code-animation-design-studio">Code Animation</a> · <a href="https://github.com/YanKaFei/kitten-punch-screenwriting">Kitten Punch</a></sub></p>

<p align="center">
  <a href="README.md">中文</a> ·
  <b>English</b> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="https://github.com/YanKaFei/code-animation-design-studio/releases/tag/v3.0.0-alpha.7"><img src="https://img.shields.io/badge/version-3.0.0--alpha.7-22ee88?style=flat-square" alt="version"></a>
  <img src="https://img.shields.io/badge/license-MIT-4169eb?style=flat-square" alt="license">
  <img src="https://img.shields.io/badge/platform-macOS%20arm64-lightgrey?style=flat-square" alt="platform">
  <img src="https://img.shields.io/badge/node-%E2%89%A522-339933?style=flat-square" alt="node">
  <img src="https://img.shields.io/badge/Remotion-4.0.532-0b84f3?style=flat-square" alt="remotion">
  <img src="https://img.shields.io/badge/status-internal%20alpha-orange?style=flat-square" alt="status">
</p>

<h3 align="center">Turn one brief into a deterministic, reviewable motion film — written as code.</h3>

<p align="center">
  A <b>Codex plugin</b> and <b>DeepSeek Harness–ready</b> toolchain for code-driven motion design.<br>
  <code>MotionIR → Remotion → MP4</code>, with frame-exact review evidence and a final gate that refuses to ship films nobody has watched.
</p>

## Four short loops, then the full film

<p align="center"><sub>Rendered by this toolchain · 2–3 s each · loops automatically</sub></p>

<p align="center"><img src="assets/media/loops/01-assemble.webp" alt="Glyph assembly" width="100%"></p>
<p align="center"><sub><b>01 · Glyph assembly</b> — scramble resolves into the opening words</sub></p>

<p align="center"><img src="assets/media/loops/02-type.webp" alt="Type compression" width="100%"></p>
<p align="center"><sub><b>02 · Type compression</b> — the hero line squeezes, overshoots, lands</sub></p>

<p align="center"><img src="assets/media/loops/03-portal.webp" alt="Symbol field and portal" width="100%"></p>
<p align="center"><sub><b>03 · Field & portal</b> — the symbol field takes over; a star morphs into an arrow</sub></p>

<p align="center"><img src="assets/media/loops/04-land.webp" alt="Words become the name" width="100%"></p>
<p align="center"><sub><b>04 · Words become the name</b> — the dense field collapses into the brand line</sub></p>

<p align="center"><sub>Full 12-second film → <a href="assets/media/demo.mp4">demo.mp4</a> · 1920×462 / 30 fps / 3 MB</sub></p>

---

## Not another prompt-to-video model

There is no model here. No upload, no queue, no black box. **The film is code** — a `film.json`, a MotionIR track and a Remotion project you can read, diff, rewind and re-render. The agent writes the film; the CLI proves it was rendered, proves every frame is stable, and refuses to call it finished until a human has actually watched it.

| | |
|---|---|
| **48** CLI commands | plan, validate, compile, render, review, bind evidence |
| **8** agent skills | one main entry + camera, typography, music, captions, kinetic UI… |
| **4** integrated capabilities | structured field, carrier takeover, material typography, 2.5D stage |
| **5** offline reference packs | 1,674 hash-pinned files, 49 transitions, 8 clip grammars |

## Why it is different

- **Deterministic by construction.** Project source is scanned for `Math.random`, `Date.now`, `performance.now`, `requestAnimationFrame` and CSS animation. Every frame is a pure function of `frame`. `review` re-renders sampled frames after other seeks — in our test all four repeat probes came back byte-identical.
- **Evidence, not adjectives.** `qa-evidence` binds the video, the plan, the source and every extracted frame/clip by SHA-256. Change one byte and the review record stops vouching for it.
- **An editable project, not an export.** You get `film.json`, `MotionIR.json`, TSX components and a lockfile — not a rendered blob you can never touch again.
- **Agent-native, human-final.** Skills and CLI are built for Codex / DeepSeek Harness to drive; the creative plan is written by the agent, the delivery decision stays with a person.
- **Local only.** No MCP server, no remote account, no telemetry, no generated-video API. Chrome and ffmpeg run on your machine.

## What is inside

- **MotionIR v1** — global-frame entities, events, property tracks and shared elements, compiled into the existing Remotion renderer. No second timeline.
- **StructuredInformationField** — background type actively opens a reading gap for a title or lyric (`MAKE_ROOM_FOR_ANCHOR`).
- **VisualCarrierTakeover** — a two-phrase handoff where the same carrier survives the cut.
- **TypographyMaterialField** — macro text decomposes into a persistent material field and reassembles.
- **SpatialStage (bounded 2.5D)** — a planar stage with depth projection, region binding and surface-attached type; not a general 3D engine.
- **Music / lyrics timeline (partial)** — librosa analysis, canonical frames and `MusicEventRef → MotionIR` binding; automatic singing alignment is **not validated**.
- **Reference library** — five MIT-licensed packs, 49 canvas transitions, 8 clip grammars, Lemo CRT, offline search and export.

## How it works

<p align="center">
  <img src="assets/pipeline-v2.svg" alt="Creative pipeline: brief → plan → route → MotionIR → Remotion → review gate" width="100%">
</p>

1. **Brief** — `creative-start` records the brief hash.
2. **Construction plan** — the agent writes *what visibly changes*, not a style card.
3. **Route** — `creative-route` maps mechanisms onto integrated capabilities, or returns an explicit capability gap.
4. **Compile** — FAST compiles a DirectorPlan; CUSTOM/HYBRID scaffolds an isolated project module for the agent to author.
5. **Render** — MotionIR drives Remotion; every frame is deterministic.
6. **Review** — stills at every score event, transition and landing, plus repeated seeks; the human watches at normal speed.
7. **Ship** — `render --final` only after a current, frame-complete review; evidence stays bound to the exact bytes.

## Quick start

**Requirements:** macOS arm64 · Node ≥ 22 · Google Chrome · `ffmpeg` and `ffprobe` on your `PATH`.

```bash
# ffmpeg + ffprobe (the repo intentionally does not ship the 47 MB GPL binary)
brew install ffmpeg

git clone https://github.com/YanKaFei/code-animation-design-studio.git
cd code-animation-design-studio/plugin
npm ci --omit=dev --ignore-scripts
node scripts/framecode.mjs doctor

# create the original 12-second mechanism demo
node scripts/framecode.mjs init --project ~/Films/hello --motion-demo
cd ~/Films/hello && npm ci && cd -

# technical review → draft render
node scripts/framecode.mjs review --project ~/Films/hello
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/draft.mp4
```

Then open `~/Films/hello/review/`, watch the frames, play the MP4 at normal speed, write an honest `review/visual-review.json`, and only then:

```bash
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/final.mp4 --final
```

> Environment overrides: `FRAMECODE_CHROME` for the browser, `KINETIC_FFMPEG` for a custom ffmpeg build.

## Works with Codex

This repository is a local plugin marketplace: [`plugin/`](plugin) is the plugin, [`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json) is the marketplace entry.

- Open the repository in Codex and enable **Code Animation Design Studio**, or point your local plugin directory at `plugin/`.
- Invoke `$code-animation-design-studio`.
- Read [`plugin/skills/code-animation-design-studio/SKILL.md`](plugin/skills/code-animation-design-studio/SKILL.md) for the full creative workflow.

## Works with DeepSeek Harness

The CLI is harness-agnostic — any agent with a shell can drive it. DSH also reads the skills directly (symlinks are supported):

```bash
git clone https://github.com/YanKaFei/code-animation-design-studio.git ~/code-animation-design-studio
for s in ~/code-animation-design-studio/plugin/skills/code-animation-design-studio*; do
  ln -sfn "$s" ~/.dsh/skills/"$(basename "$s")"
done
```

Then ask for `$code-animation-design-studio`, or invoke the CLI directly:

```bash
node ~/code-animation-design-studio/plugin/scripts/framecode.mjs capabilities
```

> This project's own analysis run — doctor, 4/4 smoke tests, 31 review stills, a 360-frame MP4 render and a reference-video study — was executed inside **DeepSeek Harness**. See [`docs/DSH.md`](docs/DSH.md).

## Capabilities & status

| Capability | What it does | Renderer | Status |
|---|---|---|---|
| `StructuredInformationField` | type field opens a reading gap for an anchor | SVG | `INTEGRATED / NOT_VALIDATED` |
| `VisualCarrierTakeover` | two-phrase carrier handoff across a cut | SVG | `INTEGRATED / NOT_VALIDATED` |
| `TypographyMaterialField` | macro text ⇄ persistent material field | SVG | `INTEGRATED / NOT_VALIDATED` |
| `SpatialStage` | bounded 2.5D planar stage, depth projection | ThreeCanvas | `INTEGRATED / NOT_VALIDATED` |
| `TypographyTransformation` | legacy transform, partially transferred | SVG | `PARTIALLY_TRANSFERRED` |
| `ProceduralGlyphRadialField` | experimental glyph field | SVG | `EXPERIMENTAL` |

Run `node scripts/framecode.mjs capabilities` for the machine-readable truth. **“Integrated” means it is wired into the render path — not that a directed film has validated it.** None of the four is `VALIDATED` yet, and the project says so in the CLI, the docs and this table.

## Quality gates, not vibes

<img src="assets/media/terminal.png" alt="doctor, review, render, final gate" width="100%">

- `preflight` rejects non-frame animation in project source before a single pixel is rendered.
- `review` samples every event's start, peak, after-peak and landing, then repeats seeks; different pixels are a hard error.
- `render` stages output in a same-volume temp directory, re-checks film and source hashes, and publishes with an exclusive hard link — it will not overwrite your previous take.
- `render --final` requires a **current-source** review record covering playback, audio and every score peak. A technical pass is never an aesthetic pass.
- `qa-evidence` produces a hash-bound bundle: video, plan, source, frames, clips, detector applicability.

## Honest limits

- **Internal alpha** (`3.0.0-alpha.7`). This is not a finished 3.0, and the four integrated capabilities are not yet validated by a real directed film.
- **macOS arm64 only** in practice: the verified ffmpeg, Chrome path and `say` voice path are macOS. Windows/Linux are untested.
- **No bundled ffmpeg/ffprobe** (GPL + size). Install them yourself; `doctor` will tell you what is missing.
- **The CLI does not create films.** Creative reasoning and project code come from the agent; the CLI validates, compiles and renders.
- **Human review is required** for final delivery — by design, and it is a procedural guardrail, not a cryptographic proof of human presence.
- **Not in scope:** AI video generation, cloud rendering, multi-user collaboration.

## Repository map

```
.
├── assets/                  banner, demo video, short clips, terminal card
├── docs/                    project-level docs (this repo)
├── plugin/                  the Codex plugin
│   ├── skills/              8 agent skills
│   ├── scripts/             48 CLI commands and workflows
│   ├── runtime/             browser / audio / render runtime
│   ├── templates/remotion/  Remotion template, MotionIR, capabilities
│   ├── schemas/             film, IR, music timeline, construction plan
│   ├── docs/                architecture, QA protocol, migration, references
│   ├── vendor/              5 hash-pinned reference packs + licenses
│   └── examples/            briefs and studio-design samples
└── .agents/plugins/         local Codex marketplace entry
```

## Documentation

| Document | What it covers |
|---|---|
| [Unified workflow](plugin/docs/UNIFIED_INTERNAL_ALPHA_WORKFLOW.md) | brief → construction plan → route → compile → review |
| [MotionIR v1](plugin/docs/architecture/MOTION_IR_V1.md) | global frames, entities, events, shared elements |
| [Project module authoring](plugin/docs/PROJECT_MODULE_AUTHORING.md) | writing and approving project-local code |
| [QA evidence protocol](plugin/docs/QA_EVIDENCE_PROTOCOL.md) | hash-bound review bundles and invalidation rules |
| [Reference library](plugin/docs/REFERENCE_LIBRARY.md) | 5 packs, 49 transitions, 8 grammars |
| [Studio compatibility](plugin/docs/STUDIO_COMPATIBILITY.md) | migrating 2.1 projects |
| [Third-party notices](plugin/THIRD_PARTY.md) | versions, licenses and scope |

## License & credits

Original code in this repository is released under the **MIT License** — see [LICENSE](LICENSE). Bundled third-party material keeps its own license: Remotion, Three.js, threejs-previz, Archivo / IBM Plex Mono / ZCOOL fonts, and five MIT reference packs. The FFmpeg binary is **not** redistributed; if you add one, GPL obligations apply. Full details in [plugin/THIRD_PARTY.md](plugin/THIRD_PARTY.md).

<p align="center">
  <sub>Built by <a href="https://github.com/YanKaFei">SaltCoffee</a> · 中文 · English · 한국어 · 日本語 · Français</sub><br>
  <sub>If this saves you a render, a star helps other motion people find it.</sub>
</p>

---

## Visual Ecosystem Matrix

Eight repositories, one production chain from script to screen. Each works alone; together they compose. This README set is independent in five languages, with Chinese as the reference edition.

| Module | What it is |
|---|---|
| [Costume](https://github.com/YanKaFei/Costume-Director-Vault-Starter) | Costume visual knowledge base: structure, material, garments and full looks |
| [Art](https://github.com/YanKaFei/art-aesthetic-vault-2.0) | Art style vault: visual language as verifiable references and prompts |
| [ASCII Cinema](https://github.com/YanKaFei/ascii-cinema-engine) | ASCII cinema engine: 240×120 character frames, deterministic rendering |
| [ASCII H3](https://github.com/YanKaFei/ascii-h3-director) | ASCII / kinetic-type director: compile one line into a transformation chain |
| [2D MV](https://github.com/YanKaFei/2d-limited-mv-studio) | 2D anime MV studio: one character image, one song, one finished film |
| [Virtual Heroine](https://github.com/YanKaFei/virtual-heroine-atlas) | Virtual heroine atlas: 132 characters, design and virality dissected |
| [Code Animation](https://github.com/YanKaFei/code-animation-design-studio) | Code-animation studio: MotionIR → Remotion → MP4 |
| [Kitten Punch](https://github.com/YanKaFei/kitten-punch-screenwriting) | Screenwriting and script diagnosis: 14 evidence-based QC gates |

<p align="center"><sub>Visual Ecosystem Matrix · Visual Ecosystem Matrix</sub></p>
