# Changelog

## 3.0.0-alpha.7

Packaged candidate built from the verified alpha.6 sources.

- **Lazy font parser** — fresh installs no longer fail at startup when runtime dependencies are missing; `doctor` and `capabilities` run immediately.
- **Clean template copy** — project creation, authoring workspaces and migration share one Remotion template copy function; new projects install from their lockfile instead of inheriting a ~285 MB dependency cache.
- **Preflight before Remotion** — MP4 extension, frame size, scale, quality and output/report collisions are checked before loading the renderer; previews fall back to native size when half-size cannot produce a legal MP4.
- **Atomic delivery** — renders stage on the same volume and publish exclusively; failures clean only their own temporary files.
- **Snapshot rendering** — the renderer uses the preflighted Film snapshot and re-checks Film, source and asset digests before publishing.
- **Migration fingerprints** — alpha.6 template fingerprint registered; migrated projects keep the original Film bytes and inherit no approvals or caches.

Verification for this candidate: 232 source regressions, 4 packaged smoke checks, 120 plan checks, typecheck, build and capability wiring. See [AUDIT.md](AUDIT.md).

## Earlier lines

- 3.0.0-alpha.4–alpha.6 — reference effects, Director's Desk, project module v2, five offline reference packs, Huashu transitions, Lemo CRT.
- 2.1 — Kinetic Code Studio production workflow: camera language, kinetic typography, music director, captions, final-review gate.
- 0.2 — project-level code workbench.

Historical notes live in [plugin/CANDIDATE_STATUS.md](plugin/CANDIDATE_STATUS.md), [plugin/README.md](plugin/README.md) and [plugin/docs/UPDATE-2.1.md](plugin/docs/UPDATE-2.1.md).
