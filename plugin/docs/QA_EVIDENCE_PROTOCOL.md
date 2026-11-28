# Rendered-video QA evidence

The isolated candidate supports `qa-evidence` and `qa-evidence-verify`. These commands inspect an **existing** MP4 and authored plan/film files; they do not run a project-level animation module or render a new film.

`director-qa-probe` now invokes this protocol for every automatically located VisualState motion window and places a `review-evidence/HASHED_REVIEW_EVIDENCE.json` bundle beside its existing reports. The affected region is honestly `full-frame` for those global motion windows; a more local validator must supply its own region. Existing project-module `authoring-audit` retains its execution approval gate and applicability logic. Its existing reports can be bound to a rendered-video bundle via `qa-evidence` after the authorized render; this gate does not auto-execute or alter that command.

```bash
node scripts/framecode.mjs qa-evidence --spec review-spec.json --out empty-evidence-dir
node scripts/framecode.mjs qa-evidence-verify --record empty-evidence-dir/HASHED_REVIEW_EVIDENCE.json
node scripts/framecode.mjs qa-evidence-verify --record empty-evidence-dir/HASHED_REVIEW_EVIDENCE.json --video /new/location/same-video.mp4
```

The JSON spec supplies `projectId`, `video`, `filmFile`, `planFile`, `planKind` (`DirectorPlan` or `VisualConstructionPlan`), `codeFiles`, `configFiles`, optional `formalIntentContract`, and `findings`. Each applicable finding supplies an exact global `frame`, `validatorId`, `level`, `expectedIntent`, `observedMetric`, normalized `affectedRegion`, and a short clip window. The output binds the rendered video, film, plan, code/configuration files, exact frame/timecode, still PNG and motion clip by SHA-256. Verification re-extracts each claimed still **and** motion clip from the current MP4. The verifier reads legacy v1 records and emits v2 records.

Verification reports three separate fields: `mediaEvidenceValidity`, `intentInterpretationValidity`, and `validatorResultValidity`. Moving an identical MP4 does not invalidate its visual evidence; pass `--video` for its new path. `--plan` and `--intent-contract` can supply current intent files or objects; `--source-map` accepts a JSON object mapping previous absolute source paths to their current locations, so identical code/configuration files can move without false invalidation. A changed plan leaves the visual facts current while invalidating intent interpretation and the dependent validator result. A changed validator input invalidates only its diagnostic result. A changed video or evidence asset invalidates media evidence and dependent diagnostics. These statuses are version checks, not proof that a numerical observation is artistically correct. A different ffmpeg build prevents exact PNG/clip byte verification; use the recorded decoder for reproducibility.

`TECHNICAL_DEFECT` denotes a confirmed technical failure; `INTENT_CONFLICT` denotes a measured conflict with an authored intent; `DIRECTOR_REVIEW_REQUIRED` preserves artistic decisions for a human. `NOT_APPLICABLE` belongs in the validator applicability matrix, not as a fabricated finding. The existing project-module QA selects structural endpoint checks only for `structural-reconnection`; negative-space deformation retains those validators as `NOT_APPLICABLE`.

Real font-outline projection across viewports is `GLYPH_GEOMETRY_PROJECTION`. It is not `ACTUAL_RESPONSIVE_RENDER`; the latter requires distinct, actually reflowed renders. Hashes provide version integrity, not authorship signatures. A review record is evidence for the stated video and plan version only; it is not an automatic aesthetic approval.
