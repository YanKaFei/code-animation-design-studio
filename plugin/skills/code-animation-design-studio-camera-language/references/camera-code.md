# Camera and code contract

## Information before parameters

Write a shot row with these fields:

`time | starting knowledge | acting object | revealed relation | camera path | speed | target | FOV/roll | anchor | sound cue | hold | next handoff`

Use motion for a specific verb: follow an action, expose a bypass, inspect frozen evidence, enter a previously visible record, or recover orientation. A speed increase alone does not change meaning.

## Spatial control

- Author position and target trajectories separately. A moving position with a badly chosen target can hide the very event it follows.
- Arc-length sampling fixes unintended parameter-speed variation. Apply an intentional easing curve to distance progress afterward; equal distance does not require constant speed throughout the shot.
- Track a recognizable object through turns. Let the object cause the change; roll should have an onset, maximum and recovery tied to that event.
- Establish a large space before entering a small record inside it. Preserve either the same object, direction or projected anchor at the handoff.
- Use foreground crossings only where world-space geometry creates plausible relative motion and occlusion. A Canvas projection demo is not a complete depth renderer.
- At the destination, reduce roll and landing overshoot before the reading interval. Keep the text state stable long enough to understand the contrast.
- A hard cut may intentionally break position continuity; continuous shots should check position, direction and visible anchor at every join. Position continuity alone does not prove velocity continuity or pleasant motion.

## Deterministic implementation

Prefer `contentAt(t)` and `cameraAt(t)` pure functions. Stateful simulations require documented reset/preroll rules; they cannot automatically be treated as suitable for adaptive out-of-order subframe sampling.

Construct expensive path-length tables when the path changes. For the current implementation use `distancePath`, `samplePose`, `project` and `applyCamera` in the package's motion module. The adapter builds an orthonormal basis and converts it to a Three.js quaternion. If interpolating authored rotations, use normalized quaternion SLERP rather than Euler angle interpolation.

Do not advance animation by counting render calls. Render may sample the same frame many times and out of chronological order. Keep random noise tied to a stable seed; per-frame effects use a frame index compatible with the export FPS. The original 60 FPS source uses `round(t * 60)` so the shutter does not expose two frame-index states.

## Quality and checks

The original engine supports nested 4/12/36/108/324 temporal samples. `work/render_rule.mjs` now offers `PDOOM_QUALITY=final`, adaptive min12/max324/tol3 and shutter0.2; draft retains older settings. `PDOOM_FROM` and `PDOOM_TO` select a range within the existing 28-second scene.

```sh
PDOOM_VARIANT=rule-complex PDOOM_QUALITY=final PDOOM_FROM=18.65 PDOOM_TO=18.75 node work/render_rule.mjs video
```

Check random seeking produces identical output, bases remain finite and orthonormal, the subject remains visible, and reading holds actually settle. Verify subframe statistics and ffmpeg success. Inspect full-resolution edges for stepping; a reduced contact sheet can hide fine artifacts. Higher sampling improves temporal rendering, not narrative purpose.

Acceptance questions: What new fact appears after the move? What caused the turn? What is the viewer tracking? Can the destination be read? Does the next shot inherit a recognizable relationship?
