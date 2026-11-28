# Structured Information Field

**Maturity:** `INTEGRATED` after Capability Integration 01 engineering checks. This is not `VALIDATED`: no new finished work has passed a director's aesthetic review.

## What it does

A continuously moving information field reallocates its own glyphs and lanes, opens an explicit reading region, admits one to three anchors, and settles with the anchor as the reading target. The clear region is formed by culling and displacing field material. No opaque title matte is painted over glyphs.

The abstraction came from observing field topology, negative-space growth and text/field interaction in a reference. Reference pixels, brand words, coordinates and the Pillow prototype are not runtime inputs. Prior evidence is retained in `outputs/functional-reference-learning/`; production code does not import it.

## API and source ownership

The owning implementation is `templates/remotion/src/capabilities/structured-information-field/` inside the plugin package. `framecode.mjs init` copies this source into an editable Remotion project. `src/capabilities/registry.mjs` is the registry shared by future capability modules. The capability is selected through the existing React scene registry as `StructuredInformationFieldScene`.

For a plain-language call:

```bash
node scripts/framecode.mjs init --project /absolute/new-project \
  --intent '使用结构化信息场，让背景文字主动为“广中有青年”让出阅读空间。' \
  --preset editorial --frames 120
```

This produces `capability-spec.json` and `film.json`; the user need not author JSON. The first planner is deliberately narrow: it extracts quoted anchor text, chooses a generic preset and a content source, and exposes the resulting spec for editing. It is not an autonomous Motion Director.

Programmatic entry points: `planStructuredFieldIntent(intent, options)`, `createStructuredFieldFilm(spec, options)`, `validateSpec(spec)`, `compileMotionIR(film.motionIR, film)`, `evaluateStructuredField(spec, compiledPhrase, globalFrame, videoConfig)`, `bindPhraseToMusic(...)`, and `inspectStructuredField(...)`.

## Inputs and parameters

`StructuredInformationFieldSpec` has `content.source`, `lanes`, `clusters`, `readingRegions`, `anchors`, `layout`, `motion`, `appearance`, `timing`, `seed`, and stable `id`. `content.source.type` accepts `literal`, `tokenList`, `generatedCode`, `symbols`, `numbers`, and recursive `mixed`; tokens may be Chinese, English, symbols or numbers. The content source, palette and anchor text are independent of topology and timing.

All coordinates in the spec are normalized. `lanes` controls count, orientation, density, spacing and speed. `readingRegions` currently permits one explicit region. `anchors` permits one to three text anchors. `layout.constraints` supports `makeRoomFor`, `avoid`, `frame`, `align`, `surround` and `anchorTo`. `motion` controls opening rate, stagger, entry direction and ending. `appearance` supplies colors and font family names. `timing.durationFrames` must exactly match the compiled phrase event's inclusive frame range.

Hard ranges are enforced by `schema.mjs`; recommended ranges are advisory metadata in `parameters.mjs`. The region area cannot exceed 46% of the canvas. `quality.mjs` reports structural warnings for weak anchor/field contrast, excessive region occupancy, lost peripheral field, size hierarchy and unusually extreme parameters. These warnings are not aesthetic scores or automatic approval.

Generic `balanced`, `dense`, `editorial` and `diagonal` presets change only parameters and appearance. No preset encodes reference content.

## Motion phrase and renderer

`MAKE_ROOM_FOR_ANCHOR` has the stages field continuation → anticipation → lane reorganization → reading-space growth → anchor entrance → support stabilization. The planner writes a `capability` entity and `motionPhrase` event into MotionIR v1. `compileMotionIR` validates event ownership, duration and explicit references; the scene receives the compiled event from `Film.tsx`. The pure layout runtime is sampled with canonical global frames. It does not create another timeline.

The first renderer is SVG in Remotion. It consumes the renderer-neutral scene graph and draws lanes, persistent-slot glyphs, clusters and anchors. Fonts still use browser text shaping rather than glyph geometry; arbitrary long tokens can need a spacing adjustment. Pixi/Canvas/Three adapters are future work. Multiple reading regions and cross-shot persistence are unsupported in this first integration.

## Music and lyrics

`bindPhraseToMusic` requires an explicit beat, onset or accent `MusicEventRef`, a reviewed authoritative lyric line, clip origin in canonical source frames and a matching duration. It rejects unresolved or low-confidence tokens and verifies that the phrase anchor entrance is within three frames of the lyric line's start. The resulting event retains music and lyric provenance. It does not map every beat to motion.

The Phase 2.1 real-song asset still awaits human listening QA. Test 3 uses a narrow automatically aligned candidate whose three words are `ALIGNED` in `lyrics-review.csv`; this proves the data path, not a human-confirmed musical edit.

## Evidence and limits

Integration evidence, editable test projects, three rendered MP4s, hashes and QA reports are in `outputs/capability-integration-01/`. The previous reference-learning evidence remains untouched. This capability is one transferable construction mechanism; it does not establish complete reference understanding, glyph morphing, generalized 3D handoff or full MV direction.

The aesthetic knowledge vault was searched for information/typography motion and constructivist composition before tests. The cards informed visual hierarchy checks but are not hard-coded as a required style. Camera/motion recipe cards were treated separately from art-style layers.
