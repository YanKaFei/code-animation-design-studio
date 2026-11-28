# LyricsTimeline V1

Authority is the provided text. The timeline preserves full authoritativeText, exact line text/UTF-16 offsets, stable line/word/character IDs, optional language, shared duration/fps and alignment metadata. No ASR text replacement occurs.

Intl.Segmenter word/grapheme segmentation retains English words and converts Han/Japanese segments into grapheme tokens. Chinese has character tokens, not falsely asserted semantic word segmentation. A family emoji remains one grapheme. Segmentation preserves original whitespace/punctuation in authoritative lines. Punctuation need not become a timed word; character records remain available. IDs distinguish repeated lyrics by position, not just text.

Every token has aligned/interpolated/manual/unresolved, source auto/manual/corrected, confidence/null availability and original/corrections. Resolved tokens have start/end seconds and canonical global frames. Untimed tokens omit all timing fields. Interpolation is explicit and can never silently become aligned. Imported raw aligner score may be stored with scoreType separately from confidence. Lines get a derived complete range only when all their words are timed; partial lines remain unresolved. This is conservative and may hide a partially timed line in QA.

`alignLyrics` accepts evidence keyed by existing token IDs and kind words/characters; it rejects text edits, unknown IDs, duplicate evidence, inverted/overlapping/out-of-bounds ranges and timed unresolved evidence. Supplied timestamp JSON is an actual usable pipeline. It is not automatic forced alignment. A future WhisperX/MFA adapter must map raw character evidence back to authoritative offsets/IDs, mark missing characters unresolved and interpolation explicitly, without replacing text. No such automatic adapter is claimed implemented here.

`applyOverrides` preserves original supplied evidence and all correction revisions. The proof delays word-0 by 3 frames and restores its start through the same public API. Correction history includes old/new values and reason. Shared render clock, CJK and text authority have tests. Missing final lyric line remains unresolved in the delivered fixture.

Limitations: single ordered non-overlapping vocal stream; no phoneme/syllable engine, melisma model, duet overlap, automatic line windows, vocal separation or real-song alignment. Chinese and English synthetic cue tests are validated; real singing in both languages is NOT VALIDATED. Automatic alignment must be benchmarked on real song + authoritative lyrics and manually checked before Phase 2 can PASS.
