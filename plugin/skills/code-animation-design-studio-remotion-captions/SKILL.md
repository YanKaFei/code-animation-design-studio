---
name: code-animation-design-studio-remotion-captions
description: Transcribing, displaying and animating captions
metadata:
  upstream_version: "4.0.531"
---

All captions must be processed in JSON. The captions must use the [`Caption`](https://www.remotion.dev/docs/captions/caption.md) type which is the following:

```ts
import type { Caption } from "@remotion/captions";
```

This is the definition:

```ts
type Caption = {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
  pageBreakAfter?: boolean;
};
```

## Generating captions

To transcribe video and audio files to generate captions, load the [transcribe-captions.md](transcribe-captions.md) file for more instructions.

## Displaying captions

To display captions in your video, load the [display-captions.md](display-captions.md) file for more instructions.

## Importing captions

To import captions from a .srt file, load the [import-srt-captions.md](import-srt-captions.md) file for more instructions.

## Post-creation

FrameCode Director 2.0 defaults to Remotion. Use scripts/framecode.mjs and the project Studio, inspect captions, and render a complete MP4. When the active backend is Kinetic Code Studio, return to the one-line-video workflow; do not switch renderers just to display captions. The user's request for a complete MP4 takes precedence over preview-only defaults.
