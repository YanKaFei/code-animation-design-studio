<div align="center">
  <img src="assets/banner.svg" alt="코드 애니메이션 디자인 스튜디오" width="100%">
</div>

<h1 align="center">코드 애니메이션 디자인 스튜디오</h1>

<p align="center" data-ecosystem-nav="1"><sub><b>비주얼 생태계 매트릭스</b> · <a href="https://github.com/YanKaFei/Costume-Director-Vault-Starter">Costume</a> · <a href="https://github.com/YanKaFei/art-aesthetic-vault-2.0">Art</a> · <a href="https://github.com/YanKaFei/ascii-cinema-engine">ASCII Cinema</a> · <a href="https://github.com/YanKaFei/ascii-h3-director">ASCII H3</a> · <a href="https://github.com/YanKaFei/2d-limited-mv-studio">2D MV</a> · <a href="https://github.com/YanKaFei/virtual-heroine-atlas">Virtual Heroine</a> · <a href="https://github.com/YanKaFei/code-animation-design-studio">Code Animation</a> · <a href="https://github.com/YanKaFei/kitten-punch-screenwriting">Kitten Punch</a></sub></p>

<p align="center">
  <a href="README.md">中文</a> ·
  <a href="README.en.md">English</a> ·
  <b>한국어</b> ·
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

<h3 align="center">한 줄의 아이디어를, 결정론적이고 검토 가능한 코드 애니메이션으로.</h3>

<p align="center">
  코드 기반 모션 디자인을 위한 <b>Codex 플러그인</b>이자 <b>DeepSeek Harness 지원</b> 툴체인.<br>
  <code>MotionIR → Remotion → MP4</code>, 프레임 단위 검토 증거, 그리고 "아무도 보지 않은 영상은 내보내지 않는다"는 최종 게이트.
</p>

## 짧은 루프 네 개, 그다음 전체 영상

<p align="center"><sub>이 툴체인으로 직접 렌더링 · 각 2–3초 · 자동 반복</sub></p>

<p align="center"><img src="assets/media/loops/01-assemble.webp" alt="글자 조립" width="100%"></p>
<p align="center"><sub><b>01 · 글자 조립</b> — 스크램블이 열리는 단어로 풀립니다</sub></p>

<p align="center"><img src="assets/media/loops/02-type.webp" alt="타입 압축" width="100%"></p>
<p align="center"><sub><b>02 · 타입 압축</b> — 히어로 라인이 압축·오버슈트한 뒤 정착합니다</sub></p>

<p align="center"><img src="assets/media/loops/03-portal.webp" alt="심볼 필드와 포털" width="100%"></p>
<p align="center"><sub><b>03 · 심볼 필드와 포털</b> — 심볼 필드가 화면을 인수하고 별이 화살표로 변형됩니다</sub></p>

<p align="center"><img src="assets/media/loops/04-land.webp" alt="단어가 이름이 되다" width="100%"></p>
<p align="center"><sub><b>04 · 단어가 이름이 되다</b> — 밀집 필드가 브랜드 라인으로 수렴합니다</sub></p>

<p align="center"><sub>전체 12초 영상 → <a href="assets/media/demo.mp4">demo.mp4</a> · 1920×462 / 30 fps / 3 MB</sub></p>

---

## 또 하나의 "프롬프트→영상" 모델이 아닙니다

여기에는 모델도, 업로드도, 대기열도, 블랙박스도 없습니다. **영상은 곧 코드입니다.** `film.json`, MotionIR 트랙, 그리고 읽고 diff하고 되감고 다시 렌더링할 수 있는 Remotion 프로젝트. 에이전트가 영상을 쓰고, CLI는 정말로 렌더링되었는지, 모든 프레임이 안정적인지 증명하며, 사람이 실제로 보기 전에는 완료라고 말하지 않습니다.

| | |
|---|---|
| **48**개 CLI 명령 | 기획, 검증, 컴파일, 렌더, 검토, 증거 바인딩 |
| **8**개 에이전트 스킬 | 메인 진입점 + 카메라, 타이포, 음악, 자막, 키네틱 UI… |
| **4**개 통합 기능 | 구조화 정보 필드, 캐리어 인수인계, 머티리얼 타이포, 2.5D 스테이지 |
| **5**개 오프라인 참고 팩 | 해시 고정 1,674개 파일, 49개 전환, 8개 클립 문법 |

## 무엇이 다른가

- **결정론은 구조에서 나옵니다.** 프로젝트 소스에서 `Math.random`, `Date.now`, `performance.now`, `requestAnimationFrame`, CSS 애니메이션을 스캔합니다. 모든 프레임은 `frame`의 순수 함수입니다. `review`는 다른 seek 이후 샘플 프레임을 다시 렌더링합니다. 이번 실측에서 4개의 반복 프로브가 모두 바이트 단위로 일치했습니다.
- **형용사가 아니라 증거.** `qa-evidence`는 영상, 계획, 소스, 추출된 모든 프레임/클립을 SHA-256으로 묶습니다. 1바이트만 바뀌어도 기존 검토 기록은 즉시 무효가 됩니다.
- **내보내기가 아니라 편집 가능한 프로젝트.** `film.json`, `MotionIR.json`, TSX 컴포넌트, lockfile을 받습니다. 다시는 손댈 수 없는 결과물이 아닙니다.
- **에이전트가 만들고, 사람이 결정합니다.** 스킬과 CLI는 Codex / DeepSeek Harness가 구동하도록 설계되었고, 창작 계획은 에이전트가, 최종 납품 결정은 사람이 합니다.
- **완전 로컬.** MCP 서버, 원격 계정, 텔레메트리, 생성형 영상 API가 없습니다. Chrome과 ffmpeg는 당신의 컴퓨터에서 실행됩니다.

## 무엇이 들어 있나

- **MotionIR v1** — 전역 프레임, 엔티티, 이벤트, 속성 트랙, 공유 요소를 기존 Remotion 렌더러로 컴파일합니다. 두 번째 타임라인은 없습니다.
- **StructuredInformationField** — 배경 타이포가 제목이나 가사에 읽기 공간을 비켜 줍니다 (`MAKE_ROOM_FOR_ANCHOR`).
- **VisualCarrierTakeover** — 동일한 캐리어가 컷을 넘어 살아남는 2단계 인수인계.
- **TypographyMaterialField** — 거대한 텍스트가 지속적인 머티리얼 필드로 분해되었다가 다시 결합됩니다.
- **SpatialStage (제한적 2.5D)** — 깊이 투영, 영역 바인딩, 표면 부착 타이포를 갖춘 평면 스테이지. 범용 3D 엔진이 아닙니다.
- **음악 / 가사 타임라인 (부분)** — librosa 분석, 정규화 프레임, `MusicEventRef → MotionIR` 바인딩. 자동 가창 정렬은 **검증되지 않았습니다**.
- **참고 라이브러리** — MIT 라이선스 5개 팩, 49개 Canvas 전환, 8개 클립 문법, Lemo CRT, 오프라인 검색/내보내기.

## 작동 방식

<p align="center">
  <img src="assets/pipeline-v2.svg" alt="Creative pipeline: brief → plan → route → MotionIR → Remotion → review gate" width="100%">
</p>

1. **브리프** — `creative-start`가 브리프 해시를 기록합니다.
2. **구성 계획** — 에이전트가 "무엇이 눈에 보이게 변하는가"를 씁니다. 스타일 카드가 아닙니다.
3. **라우팅** — `creative-route`가 메커니즘을 통합 기능에 매핑하고, 부족하면 명시적인 기능 공백을 반환합니다.
4. **컴파일** — FAST는 DirectorPlan을 컴파일하고, CUSTOM/HYBRID는 격리된 프로젝트 모듈을 생성해 에이전트가 작성합니다.
5. **렌더** — MotionIR이 Remotion을 구동하고, 모든 프레임이 결정론적으로 평가됩니다.
6. **검토** — 모든 스코어 이벤트의 시작·피크·피크 후·정착 프레임과 반복 seek를 뽑고, 사람이 정상 속도로 봅니다.
7. **납품** — 현재 소스의 완전한 검토 기록이 있을 때만 `render --final`이 통과하며, 증거는 그 바이트에 묶입니다.

## 빠른 시작

**요구 사항:** macOS arm64 · Node ≥ 22 · Google Chrome · `PATH`에 `ffmpeg`, `ffprobe`.

```bash
# ffmpeg + ffprobe (저장소는 47 MB GPL 바이너리를 의도적으로 포함하지 않습니다)
brew install ffmpeg

git clone https://github.com/YanKaFei/code-animation-design-studio.git
cd code-animation-design-studio/plugin
npm ci --omit=dev --ignore-scripts
node scripts/framecode.mjs doctor

# 오리지널 12초 메커니즘 데모 생성
node scripts/framecode.mjs init --project ~/Films/hello --motion-demo
cd ~/Films/hello && npm ci && cd -

# 기술 검토 → 초안 렌더
node scripts/framecode.mjs review --project ~/Films/hello
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/draft.mp4
```

그다음 `~/Films/hello/review/`를 열어 프레임을 보고, MP4를 정상 속도로 재생하고, 정직하게 `review/visual-review.json`을 작성한 뒤에야:

```bash
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/final.mp4 --final
```

> 환경 변수: `FRAMECODE_CHROME`(브라우저), `KINETIC_FFMPEG`(사용자 빌드 ffmpeg).

## Codex에서 사용

이 저장소는 로컬 플러그인 마켓플레이스입니다. [`plugin/`](plugin)이 플러그인이고, [`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json)이 마켓플레이스 항목입니다.

- Codex에서 이 저장소를 열고 **코드 애니메이션 디자인 · 통합판**을 활성화하거나, 로컬 플러그인 디렉터리를 `plugin/`으로 지정하세요.
- `$code-animation-design-studio`로 호출합니다.
- 전체 창작 워크플로는 [`plugin/skills/code-animation-design-studio/SKILL.md`](plugin/skills/code-animation-design-studio/SKILL.md)를 참고하세요.

## DeepSeek Harness에서 사용

CLI는 호스트에 종속되지 않습니다. 셸이 있는 에이전트라면 무엇이든 구동할 수 있습니다. DSH는 스킬을 직접 읽을 수 있습니다(심볼릭 링크 지원).

```bash
git clone https://github.com/YanKaFei/code-animation-design-studio.git ~/code-animation-design-studio
for s in ~/code-animation-design-studio/plugin/skills/code-animation-design-studio*; do
  ln -sfn "$s" ~/.dsh/skills/"$(basename "$s")"
done
```

이제 `$code-animation-design-studio`를 요청하거나 CLI를 직접 호출하세요.

```bash
node ~/code-animation-design-studio/plugin/scripts/framecode.mjs capabilities
```

> 이 프로젝트의 분석 실측 — doctor, 4/4 스모크, 31장 검토 스틸, 360프레임 MP4 렌더, 참고 영상 분석 — 은 모두 **DeepSeek Harness** 안에서 실행되었습니다. 자세한 내용은 [`docs/DSH.md`](docs/DSH.md).

## 기능과 상태

| 기능 | 하는 일 | 렌더러 | 상태 |
|---|---|---|---|
| `StructuredInformationField` | 정보 필드가 앵커를 위해 읽기 공간을 비움 | SVG | `INTEGRATED / NOT_VALIDATED` |
| `VisualCarrierTakeover` | 2단계 캐리어가 컷을 넘어 인수인계 | SVG | `INTEGRATED / NOT_VALIDATED` |
| `TypographyMaterialField` | 거대 텍스트 ⇄ 지속 머티리얼 필드 | SVG | `INTEGRATED / NOT_VALIDATED` |
| `SpatialStage` | 제한적 2.5D 평면 스테이지, 깊이 투영 | ThreeCanvas | `INTEGRATED / NOT_VALIDATED` |
| `TypographyTransformation` | 레거시 변환, 부분 이전 | SVG | `PARTIALLY_TRANSFERRED` |
| `ProceduralGlyphRadialField` | 실험적 글리프 필드 | SVG | `EXPERIMENTAL` |

`node scripts/framecode.mjs capabilities`로 기계가 읽는 사실을 확인하세요. **"통합"은 렌더 경로에 연결되었다는 뜻이며, 실제 작품으로 검증되었다는 뜻이 아닙니다.** 네 가지 모두 아직 `VALIDATED`가 아니며, CLI·문서·이 표가 그렇게 말합니다.

## 품질 게이트, 감이 아니라

<img src="assets/media/terminal.png" alt="doctor, review, render, 최종 게이트" width="100%">

- `preflight`는 첫 픽셀을 렌더링하기 전에 프로젝트 소스의 비-프레임 애니메이션을 거부합니다.
- `review`는 모든 이벤트의 시작·피크·피크 후·정착을 샘플링하고 반복 seek를 수행합니다. 픽셀이 다르면 하드 오류입니다.
- `render`는 같은 볼륨의 임시 디렉터리에 출력하고, film과 소스 해시를 다시 확인한 뒤 독점 하드 링크로 게시합니다. 이전 결과를 덮어쓰지 않습니다.
- `render --final`은 **현재 소스**의 검토 기록(정상 속도 재생, 오디오 청취, 모든 스코어 피크 확인)을 요구합니다. 기술적 통과는 결코 미학적 통과가 아닙니다.
- `qa-evidence`는 영상·계획·소스·프레임·클립·검출기 적용 가능성을 해시로 묶은 번들을 만듭니다.

## 정직한 한계

- **내부 알파** (`3.0.0-alpha.7`). 완성된 3.0이 아니며, 통합된 네 기능은 아직 실제 감독 작품으로 검증되지 않았습니다.
- **실질적으로 macOS arm64 전용**: 검증된 ffmpeg, Chrome 경로, `say` 음성 경로가 모두 macOS입니다. Windows/Linux는 미검증입니다.
- **ffmpeg/ffprobe 미포함** (GPL + 용량). 직접 설치하세요. `doctor`가 무엇이 빠졌는지 알려줍니다.
- **CLI는 창작하지 않습니다.** 창작 추론과 프로젝트 코드는 에이전트가 담당하고, CLI는 검증·컴파일·렌더만 합니다.
- **최종 납품에는 사람의 검토가 필요합니다.** 이는 절차적 안전장치이며, 사람의 존재를 암호학적으로 증명하는 장치는 아닙니다.
- **범위 밖:** AI 영상 생성, 클라우드 렌더링, 다중 사용자 협업.

## 저장소 구조

```
.
├── assets/                  배너, 데모 영상, 짧은 클립, 터미널 카드
├── docs/                    저장소 수준 문서 (DSH 연동 등)
├── plugin/                  Codex 플러그인 본체
│   ├── skills/              8개 에이전트 스킬
│   ├── scripts/             48개 CLI 명령과 워크플로
│   ├── runtime/             브라우저 / 오디오 / 렌더 런타임
│   ├── templates/remotion/  Remotion 템플릿, MotionIR, 기능 렌더러
│   ├── schemas/             film, IR, 음악 타임라인, 구성 계획
│   ├── docs/                아키텍처, QA 프로토콜, 마이그레이션, 참고 자료
│   ├── vendor/              해시 고정 5개 참고 팩 + 라이선스
│   └── examples/            브리프와 스튜디오 디자인 예시
└── .agents/plugins/         로컬 Codex 마켓플레이스 항목
```

## 문서

| 문서 | 내용 |
|---|---|
| [통합 워크플로](plugin/docs/UNIFIED_INTERNAL_ALPHA_WORKFLOW.md) | 브리프 → 구성 계획 → 라우팅 → 컴파일 → 검토 |
| [MotionIR v1](plugin/docs/architecture/MOTION_IR_V1.md) | 전역 프레임, 엔티티, 이벤트, 공유 요소 |
| [프로젝트 모듈 작성](plugin/docs/PROJECT_MODULE_AUTHORING.md) | 프로젝트 로컬 코드 작성과 승인 |
| [QA 증거 프로토콜](plugin/docs/QA_EVIDENCE_PROTOCOL.md) | 해시 바인딩 번들과 무효화 규칙 |
| [참고 라이브러리](plugin/docs/REFERENCE_LIBRARY.md) | 5개 팩, 49개 전환, 8개 문법 |
| [버전 호환과 마이그레이션](plugin/docs/STUDIO_COMPATIBILITY.md) | 2.1 프로젝트 이어받기 |
| [서드파티 고지](plugin/THIRD_PARTY.md) | 버전, 라이선스, 통합 범위 |

## 라이선스와 크레딧

이 저장소의 자체 코드는 **MIT License**로 공개됩니다 — [LICENSE](LICENSE) 참고. 포함된 서드파티 자료는 각자의 라이선스를 유지합니다: Remotion, Three.js, threejs-previz, Archivo / IBM Plex Mono / ZCOOL 폰트, 5개 MIT 참고 팩. FFmpeg 바이너리는 **재배포하지 않습니다**. 직접 추가할 경우 GPL 의무가 적용됩니다. 자세한 내용은 [plugin/THIRD_PARTY.md](plugin/THIRD_PARTY.md).

<p align="center">
  <sub><a href="https://github.com/YanKaFei">SaltCoffee</a> 제작 · 中文 · English · 한국어 · 日本語 · Français·</sub><br>
  <sub>렌더링 한 번을 아껴 주었다면, Star 하나가 더 많은 모션 디자이너에게 이 저장소를 알려 줍니다.</sub>
</p>

---

## 비주얼 생태계 매트릭스

여덟 개의 저장소, 시나리오에서 완성 영상까지 이어지는 하나의 제작 체인. 각각 단독으로도, 조합해서도 쓸 수 있습니다. 다섯 언어의 README는 서로 독립적이며, 중국어판이 기준입니다.

| 모듈 | 소개 |
|---|---|
| [Costume](https://github.com/YanKaFei/Costume-Director-Vault-Starter) | 의상 비주얼 지식 베이스: 구조·소재·아이템·완성 룩 |
| [Art](https://github.com/YanKaFei/art-aesthetic-vault-2.0) | 아트 스타일 아카이브: 시각 언어를 검증 가능한 근거와 프롬프트로 |
| [ASCII Cinema](https://github.com/YanKaFei/ascii-cinema-engine) | ASCII 시네마 엔진: 240×120 문자 프레임과 결정적 렌더링 |
| [ASCII H3](https://github.com/YanKaFei/ascii-h3-director) | ASCII / 키네틱 타이포 연출: 한 문장을 변형 체인으로 컴파일 |
| [2D MV](https://github.com/YanKaFei/2d-limited-mv-studio) | 2D 애니메이션 MV 스튜디오: 캐릭터 이미지 하나, 노래 하나, 완성된 영상 |
| [Virtual Heroine](https://github.com/YanKaFei/virtual-heroine-atlas) | 버추얼 히로인 도감: 132명의 디자인과 확산 분석 |
| [Code Animation](https://github.com/YanKaFei/code-animation-design-studio) | 코드 애니메이션 스튜디오: MotionIR → Remotion → MP4 |
| [Kitten Punch](https://github.com/YanKaFei/kitten-punch-screenwriting) | 시나리오 진단·각본 강화: 14단계 증거 기반 QC |

<p align="center"><sub>비주얼 생태계 매트릭스 · Visual Ecosystem Matrix</sub></p>
