# Reference-learning gates

`OBSERVE → DECOMPOSE → ABSTRACT → RECONSTRUCT → TRANSFER → INTEGRATE → VALIDATE`

| Gate | Evidence required | Maturity after gate |
|---|---|---|
| Observe | Time-coded footage and measurable visual field observations | `OBSERVED` |
| Decompose | Entities, roles, constraints, trajectories and negative-space behavior | `ANALYZED` |
| Abstract | Renderer-independent grammar, parameters and candidate phrase | remains `ANALYZED` |
| Reconstruct | Isolated implementation demonstrates the observed mechanism | `RECONSTRUCTED` |
| Transfer | New content and parameters work without reference-specific constants | `TRANSFERRED` |
| Integrate | Owning plugin source, registry, MotionIR, renderer, tests and user entry point | `INTEGRATED` |
| Validate | A new real work succeeds and passes director review | `VALIDATED` |

`RECONSTRUCTED` is not learned. `TRANSFERRED` demonstrates functional learning, but says nothing about production ownership. `INTEGRATED` means the plugin owns a reusable capability, not that its taste is proven. `VALIDATED` requires a later real-work review and cannot be self-declared by the integration test.

Retain provenance: original reference analysis, reconstruction, transfer test and director review may answer where an abstraction came from. Production runtime must never import reference footage, experimental output paths or case-specific coordinates/text. New capabilities repeat the same gates; their status belongs in `CapabilityRegistry`.

## In Studio 3.0

Start with the official `study` workflow, then use the Creative Router to decide whether a reference mechanism can be expressed by an existing capability or needs a project module. Keep research, ablation videos and approvals with their source project. Use `npm run check:capabilities` to check wiring before publishing a candidate. The audit proves the registry, MotionIR, scene bindings and release statuses agree. It cannot prove visual quality or promote experiments.
