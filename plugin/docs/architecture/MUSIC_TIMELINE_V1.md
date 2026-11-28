# Canonical MusicTimeline V1

Music file → Node AudioAnalysisAdapter → isolated Python analysis CLI → raw seconds JSON → canonical Phase 1 time model → Ajv structural validation + semantic validation → frozen JSON → Remotion. No Python/model call occurs during rendering.

Executable contract: templates/remotion/src/lib/music-timeline.mjs and .d.mts. Schemas: schemas/music-timeline.schema.json, schemas/lyrics-timeline.schema.json. ESM/declaration split follows Phase 1; TypeScript/Remotion owns motion and rendering. Ajv 8.20.0 is an analysis CLI dependency, not a browser/model dependency.

`version:'1.0'`, source decoded-audio information/path/hash, durationSeconds/durationFrames/fps; tempo global estimate/candidates/changes; beats/downbeats/onsets/energy/sections/accents; optional lyrics; analysis; rhythm hierarchy; correctionHistory. `source.sampleRate/channels/decodedSampleCount` describe the normalized analysis signal, not original encoded channel layout. source.sha256 hashes input file bytes. Original artifact and analysis parameters are retained.

All event points carry timeSeconds + globalFrame. Ranges carry start/end seconds and frames; sections also expose the start point. Lyrics references resolve startSeconds/startFrame into timeSeconds/globalFrame. Conversion always calls Phase 1 `secondsToGlobalFrame(seconds(s),fps)` with nearest rounding. Duration uses the same conversion. Audio sample/hop indexes are Python internals only. A last subframe timestamp whose nearest frame equals the exclusive duration has no renderable frame; normalization omits it from event collections, retaining raw evidence in music-analysis.json. No global/local guessing or independent audio-frame clock.

Tempo changes have timestamp/frame/BPM fields; current analyzer explicitly reports NOT ANALYZED, not constant-tempo certainty. Candidate window frequencies and event strength are descriptors, not probabilities. Null confidence always has confidenceUnavailable=true. Sections keep labelConfidence and boundaryConfidence separately; default one whole-source `unknown` range is a declared fallback, not segmentation success. Python onsets are transients, not kick/snare labels.

Energy stores RMS, normalized magnitude, short-term change, localPeak and centroid. Curve points are about 0.1s apart plus peaks; sparse accents use energy peaks. Neither is automatically injected into MotionIR. Macro references sections. Meso derives complete bars and 2/4/8-bar groups only from supplied/known downbeats; missing final boundary produces no complete last bar. Phrase understanding remains UNKNOWN. Micro unifies beats/onsets/accents/downbeats/timed lyric tokens as references.

Music event IDs and indexes are stable in a frozen artifact. Use `resolveMusicEvent` then `bindMusicEvent` for ONE explicitly selected source ID. The result must still pass the unchanged MotionIR compiler to validate entity lifetime, channel ownership and continuity. Explicit test binding beats-8 → global135 → circle scale pulse. No effect selection, loop over beats for camera, or Motion Director exists in this phase.

Override V1: `{version:'1.0',operations:[{collection,id,set,reason}]}`. Editable collections: beats/downbeats/onsets/accents/sections/words/characters. Modify seconds, never computed frames. After correction, frames and hierarchy recompute, original evidence remains, and before/after/reason/revision append. Corrections cannot rewrite text or arbitrary fields. Resolving an unresolved lyric requires explicit manual/aligned/interpolated status and both range ends. Bad order/ranges, broken downbeat→beat references, stale frames and stale hierarchy reject atomically. Related beat/downbeat timestamps must be corrected together. Inserts/deletes, tempo editing, negative pickup bars and overlapping vocal parts are outside V1.

## Reproduce analysis

Run in plugin root, Node >=22. Python 3.12 ARM64 is tested; no global package installation:

```bash
npm ci --cache ./work/npm-cache
python3.12 -m venv ./work/music-venv
./work/music-venv/bin/python -m pip install --cache-dir ./work/pip-cache -r requirements/music-analysis.lock.txt
python3 scripts/create-music-fixtures.py --output ./work/music-fixtures
node scripts/music-timeline.mjs analyze --audio ./work/music-fixtures/metronome-120bpm.wav --python ./work/music-venv/bin/python --fps 30 --output ./work/music-analysis
node scripts/music-timeline.mjs validate --timeline ./work/music-analysis/music-timeline.json
```

Use `--lyrics TEXT --language zh --timings EVIDENCE.json` to import supplied timing. Without evidence, every token remains unresolved. `correct --timeline FILE --overrides EDITS.json --output CORRECTED.json` preserves raw evidence and produces a new validated artifact. `scripts/audio-analysis.py sonify --audio ORIGINAL.wav --timeline FROZEN.json --output CLICK.wav` creates distinct beat/downbeat/section cues. UNKNOWN downbeats produce no invented cues; the delivered differentiated-cue sample uses a separately labeled manual synthetic meter artifact.

Rendering consumes only validated JSON in shot.props.musicTimeline. `LyricsDebug` shows current line/token, global frame/time and provenance. It is a diagnostic component, not a typography/MV director. Editable proof project and MP4 are separate from plugin source.
