<div align="center">
  <img src="assets/banner.svg" alt="コードアニメーション・デザインスタジオ" width="100%">
</div>

<h1 align="center">コードアニメーション・デザイン工房</h1>

<p align="center" data-ecosystem-nav="1"><sub><b>ビジュアル生態系マトリクス</b> · <a href="https://github.com/YanKaFei/Costume-Director-Vault-Starter">Costume</a> · <a href="https://github.com/YanKaFei/art-aesthetic-vault-2.0">Art</a> · <a href="https://github.com/YanKaFei/ascii-cinema-engine">ASCII Cinema</a> · <a href="https://github.com/YanKaFei/ascii-h3-director">ASCII H3</a> · <a href="https://github.com/YanKaFei/2d-limited-mv-studio">2D MV</a> · <a href="https://github.com/YanKaFei/virtual-heroine-atlas">Virtual Heroine</a> · <a href="https://github.com/YanKaFei/code-animation-design-studio">Code Animation</a> · <a href="https://github.com/YanKaFei/kitten-punch-screenwriting">Kitten Punch</a></sub></p>

<p align="center">
  <a href="README.md">中文</a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.ko.md">한국어</a> ·
  <b>日本語</b> ·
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

<h3 align="center">ひとつのアイデアを、決定論的でレビュー可能なコードアニメーションへ。</h3>

<p align="center">
  コードによるモーションデザインのための <b>Codex プラグイン</b>、かつ <b>DeepSeek Harness 対応</b>のツールチェーン。<br>
  <code>MotionIR → Remotion → MP4</code>。フレーム単位のレビュー証跡と、「誰も観ていない映像は納品しない」最終ゲート。
</p>

## 4 本のショートループ、そして本編

<p align="center"><sub>このツールチェーンで直接レンダリング · 各 2〜3 秒 · 自動ループ</sub></p>

<p align="center"><img src="assets/media/loops/01-assemble.webp" alt="文字の組み立て" width="100%"></p>
<p align="center"><sub><b>01 · 文字の組み立て</b> — スクランブルが開幕の言葉に解ける</sub></p>

<p align="center"><img src="assets/media/loops/02-type.webp" alt="タイプの圧縮" width="100%"></p>
<p align="center"><sub><b>02 · タイプの圧縮</b> — ヒーロー行が圧縮・オーバーシュートして着地</sub></p>

<p align="center"><img src="assets/media/loops/03-portal.webp" alt="シンボルフィールドとポータル" width="100%"></p>
<p align="center"><sub><b>03 · シンボルフィールドとポータル</b> — シンボルフィールドが画面を引き継ぎ、星が矢印へ変形</sub></p>

<p align="center"><img src="assets/media/loops/04-land.webp" alt="言葉が名前になる" width="100%"></p>
<p align="center"><sub><b>04 · 言葉が名前になる</b> — 密集フィールドがブランド名へ収束</sub></p>

<p align="center"><sub>本編 12 秒 → <a href="assets/media/demo.mp4">demo.mp4</a> · 1920×462 / 30 fps / 3 MB</sub></p>

---

## またひとつの「プロンプト→動画」モデルではありません

ここにモデルはありません。アップロードも、待ち行列も、ブラックボックスもありません。**映像はコードです。** `film.json`、MotionIR トラック、そして読めて、diff できて、巻き戻せて、再レンダリングできる Remotion プロジェクト。エージェントが映像を書き、CLI が「本当にレンダリングされたか」「すべてのフレームが安定しているか」を証明し、人が実際に観るまで完了とは言いません。

| | |
|---|---|
| **48** 個の CLI コマンド | 企画、検証、コンパイル、レンダリング、レビュー、証跡のバインド |
| **8** 個のエージェントスキル | メイン入口 + カメラ、タイポグラフィ、音楽、字幕、キネティック UI… |
| **4** 個の統合機能 | 構造化情報フィールド、キャリア引き継ぎ、マテリアル・タイポグラフィ、2.5D ステージ |
| **5** 個のオフライン参考パック | ハッシュ固定 1,674 ファイル、49 種のトランジション、8 種のクリップ文法 |

## 何が違うのか

- **決定論は構造から生まれます。** プロジェクトのソースから `Math.random`、`Date.now`、`performance.now`、`requestAnimationFrame`、CSS アニメーションを検出します。すべてのフレームは `frame` の純粋関数です。`review` は別の seek の後にサンプルフレームを再レンダリングします。今回の実測では、4 つの反復プローブがすべてバイト単位で一致しました。
- **形容詞ではなく証跡。** `qa-evidence` は映像、計画、ソース、抽出したすべてのフレーム/クリップを SHA-256 で結びます。1 バイト変われば、過去のレビュー記録はその瞬間に無効になります。
- **書き出し物ではなく、編集できるプロジェクト。** `film.json`、`MotionIR.json`、TSX コンポーネント、lockfile が手に入ります。二度と触れない完成品ではありません。
- **エージェントが作り、人が決める。** スキルと CLI は Codex / DeepSeek Harness が動かすために設計され、創作計画はエージェントが、最終納品の判断は人が行います。
- **完全ローカル。** MCP サーバー、リモートアカウント、テレメトリ、生成動画 API はありません。Chrome と ffmpeg はあなたのマシンで動きます。

## 中身

- **MotionIR v1** — グローバルフレーム、エンティティ、イベント、プロパティトラック、共有要素を既存の Remotion レンダラーへコンパイル。第二のタイムラインはありません。
- **StructuredInformationField** — 背景の文字がタイトルや歌詞のために読みの余白を空けます（`MAKE_ROOM_FOR_ANCHOR`）。
- **VisualCarrierTakeover** — 同じキャリアがカットを越えて生き残る 2 段階の引き継ぎ。
- **TypographyMaterialField** — 大きな文字が持続的なマテリアル・フィールドに分解され、再び組み上がります。
- **SpatialStage（限定 2.5D）** — 深度投影、領域バインド、表面付着タイポグラフィを備えた平面ステージ。汎用 3D エンジンではありません。
- **音楽 / 歌詞タイムライン（部分）** — librosa 解析、正規化フレーム、`MusicEventRef → MotionIR` バインディング。自動歌唱アラインメントは**未検証**です。
- **参考ライブラリ** — MIT の 5 パック、49 種の Canvas トランジション、8 種のクリップ文法、Lemo CRT、オフライン検索と書き出し。

## 仕組み

<p align="center">
  <img src="assets/pipeline-v2.svg" alt="Creative pipeline: brief → plan → route → MotionIR → Remotion → review gate" width="100%">
</p>

1. **ブリーフ** — `creative-start` がブリーフのハッシュを記録します。
2. **構成計画** — エージェントが「何が目に見えて変わるか」を書きます。スタイルカードではありません。
3. **ルーティング** — `creative-route` がメカニズムを統合機能へ対応付け、不足があれば明示的な機能ギャップを返します。
4. **コンパイル** — FAST は DirectorPlan をコンパイルし、CUSTOM/HYBRID は隔離プロジェクトを生成してエージェントがモジュールを書きます。
5. **レンダリング** — MotionIR が Remotion を駆動し、すべてのフレームが決定論的に評価されます。
6. **レビュー** — 各スコアイベントの開始・ピーク・ピーク後・着地のフレームと反復 seek を取得し、人が等速で観ます。
7. **納品** — 現在のソースに対する完全なレビュー記録があるときだけ `render --final` が通り、証跡はそのバイトに結び付きます。

## クイックスタート

**要件：** macOS arm64 · Node ≥ 22 · Google Chrome · `PATH` に `ffmpeg` と `ffprobe`。

```bash
# ffmpeg + ffprobe（47 MB の GPL バイナリは意図的に同梱していません）
brew install ffmpeg

git clone https://github.com/YanKaFei/code-animation-design-studio.git
cd code-animation-design-studio/plugin
npm ci --omit=dev --ignore-scripts
node scripts/framecode.mjs doctor

# オリジナルの 12 秒メカニズムデモを生成
node scripts/framecode.mjs init --project ~/Films/hello --motion-demo
cd ~/Films/hello && npm ci && cd -

# 技術レビュー → ドラフトレンダリング
node scripts/framecode.mjs review --project ~/Films/hello
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/draft.mp4
```

次に `~/Films/hello/review/` を開いてフレームを確認し、MP4 を等速で再生し、正直に `review/visual-review.json` を書いてから：

```bash
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/final.mp4 --final
```

> 環境変数：`FRAMECODE_CHROME`（ブラウザ）、`KINETIC_FFMPEG`（自前ビルドの ffmpeg）。

## Codex で使う

このリポジトリはローカル・プラグイン・マーケットプレイスです。[`plugin/`](plugin) がプラグイン、[`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json) がマーケットプレイスのエントリです。

- Codex でこのリポジトリを開き、**コードアニメーション設計 · 統合版**を有効化するか、ローカルのプラグインディレクトリを `plugin/` に向けます。
- `$code-animation-design-studio` で呼び出します。
- 制作フローの全体は [`plugin/skills/code-animation-design-studio/SKILL.md`](plugin/skills/code-animation-design-studio/SKILL.md) を参照。

## DeepSeek Harness で使う

CLI はホスト非依存です。シェルを持つエージェントなら何でも動かせます。DSH はスキルを直接読み込めます（シンボリックリンク対応）。

```bash
git clone https://github.com/YanKaFei/code-animation-design-studio.git ~/code-animation-design-studio
for s in ~/code-animation-design-studio/plugin/skills/code-animation-design-studio*; do
  ln -sfn "$s" ~/.dsh/skills/"$(basename "$s")"
done
```

あとは `$code-animation-design-studio` を依頼するか、CLI を直接呼び出します。

```bash
node ~/code-animation-design-studio/plugin/scripts/framecode.mjs capabilities
```

> このプロジェクトの分析実測 — doctor、4/4 スモーク、31 枚のレビュースチル、360 フレームの MP4 レンダリング、参考映像の分解 — はすべて **DeepSeek Harness** 内で実行されました。詳細は [`docs/DSH.md`](docs/DSH.md)。

## 機能とステータス

| 機能 | 役割 | レンダラー | ステータス |
|---|---|---|---|
| `StructuredInformationField` | 情報フィールドがアンカーのために読みの余白を空ける | SVG | `INTEGRATED / NOT_VALIDATED` |
| `VisualCarrierTakeover` | 2 段階のキャリアがカットを越えて引き継がれる | SVG | `INTEGRATED / NOT_VALIDATED` |
| `TypographyMaterialField` | 大きな文字 ⇄ 持続するマテリアル・フィールド | SVG | `INTEGRATED / NOT_VALIDATED` |
| `SpatialStage` | 限定 2.5D 平面ステージと深度投影 | ThreeCanvas | `INTEGRATED / NOT_VALIDATED` |
| `TypographyTransformation` | 旧来の変形、部分移行 | SVG | `PARTIALLY_TRANSFERRED` |
| `ProceduralGlyphRadialField` | 実験的なグリフフィールド | SVG | `EXPERIMENTAL` |

`node scripts/framecode.mjs capabilities` で機械可読な事実を確認できます。**「統合」はレンダリング経路に接続されたという意味で、実作品で検証されたという意味ではありません。** 4 つはいずれもまだ `VALIDATED` ではなく、CLI・ドキュメント・この表がそう明記しています。

## 品質ゲートであり、印象ではない

<img src="assets/media/terminal.png" alt="doctor、review、render、最終ゲート" width="100%">

- `preflight` は最初のピクセルを描く前に、プロジェクトソースの非フレームアニメーションを拒否します。
- `review` は各イベントの開始・ピーク・ピーク後・着地をサンプリングし、反復 seek を行います。ピクセルが違えばハードエラーです。
- `render` は同一ボリュームの一時ディレクトリに出力し、film とソースのハッシュを再確認してから排他的ハードリンクで公開します。前回のテイクを上書きしません。
- `render --final` は**現在のソース**のレビュー記録（等速再生、音声試聴、すべてのスコアピーク確認）を要求します。技術的な通過は決して美的な通過ではありません。
- `qa-evidence` は映像・計画・ソース・フレーム・クリップ・検出器の適用可否をハッシュで結んだバンドルを作ります。

## 正直な限界

- **内部アルファ**（`3.0.0-alpha.7`）。完成した 3.0 ではなく、統合された 4 機能はまだ実際の監督作品で検証されていません。
- **実質 macOS arm64 専用**：検証済みの ffmpeg、Chrome パス、`say` 音声経路はいずれも macOS です。Windows/Linux は未検証。
- **ffmpeg/ffprobe 非同梱**（GPL とサイズのため）。自分で導入してください。何が足りないかは `doctor` が教えます。
- **CLI は創作しません。** 創作推論とプロジェクトコードはエージェントが担い、CLI は検証・コンパイル・レンダリングのみを行います。
- **最終納品には人によるレビューが必要**です。これは手続き上のガードレールであり、人の存在を暗号学的に証明するものではありません。
- **対象外：** AI 動画生成、クラウドレンダリング、複数人コラボレーション。

## リポジトリ構成

```
.
├── assets/                  バナー、デモ映像、ショートクリップ、ターミナルカード
├── docs/                    リポジトリ直下のドキュメント（DSH 連携など）
├── plugin/                  Codex プラグイン本体
│   ├── skills/              8 個のエージェントスキル
│   ├── scripts/             48 個の CLI コマンドとワークフロー
│   ├── runtime/             ブラウザ / 音声 / レンダリング・ランタイム
│   ├── templates/remotion/  Remotion テンプレート、MotionIR、機能レンダラー
│   ├── schemas/             film、IR、音楽タイムライン、構成計画
│   ├── docs/                アーキテクチャ、QA プロトコル、移行、参考資料
│   ├── vendor/              ハッシュ固定の参考パック 5 種 + ライセンス
│   └── examples/            ブリーフとスタジオデザインの例
└── .agents/plugins/         ローカル Codex マーケットプレイス項目
```

## ドキュメント

| ドキュメント | 内容 |
|---|---|
| [統合ワークフロー](plugin/docs/UNIFIED_INTERNAL_ALPHA_WORKFLOW.md) | ブリーフ → 構成計画 → ルーティング → コンパイル → レビュー |
| [MotionIR v1](plugin/docs/architecture/MOTION_IR_V1.md) | グローバルフレーム、エンティティ、イベント、共有要素 |
| [プロジェクトモジュール作成](plugin/docs/PROJECT_MODULE_AUTHORING.md) | プロジェクトローカルコードの作成と承認 |
| [QA 証跡プロトコル](plugin/docs/QA_EVIDENCE_PROTOCOL.md) | ハッシュバインドと無効化ルール |
| [参考ライブラリ](plugin/docs/REFERENCE_LIBRARY.md) | 5 パック、49 トランジション、8 文法 |
| [バージョン互換と移行](plugin/docs/STUDIO_COMPATIBILITY.md) | 2.1 プロジェクトの継承 |
| [サードパーティ通知](plugin/THIRD_PARTY.md) | バージョン、ライセンス、統合範囲 |

## ライセンスとクレジット

このリポジトリの独自コードは **MIT License** で公開されています — [LICENSE](LICENSE) を参照。同梱のサードパーティ資料はそれぞれのライセンスを保持します：Remotion、Three.js、threejs-previz、Archivo / IBM Plex Mono / ZCOOL フォント、5 つの MIT 参考パック。FFmpeg バイナリは**再配布しません**。独自に追加する場合は GPL の義務が適用されます。詳細は [plugin/THIRD_PARTY.md](plugin/THIRD_PARTY.md)。

<p align="center">
  <sub><a href="https://github.com/YanKaFei">SaltCoffee</a> 制作 · 中文 · English · 한국어 · 日本語 · Français</sub><br>
  <sub>レンダリング一回分の時間を節約できたなら、スターがより多くのモーションデザイナーに届ける助けになります。</sub>
</p>

---

## ビジュアル生態系マトリクス

8 つのリポジトリ、脚本から完成映像までの一本の制作チェーン。単体でも、組み合わせても使えます。5 言語の README はそれぞれ独立しており、中国語版が基準です。

| モジュール | 概要 |
|---|---|
| [Costume](https://github.com/YanKaFei/Costume-Director-Vault-Starter) | 衣装ビジュアル知識ベース：構造・素材・アイテム・コーデ |
| [Art](https://github.com/YanKaFei/art-aesthetic-vault-2.0) | アートスタイル倉庫：視覚言語を検証可能な根拠とプロンプトへ |
| [ASCII Cinema](https://github.com/YanKaFei/ascii-cinema-engine) | ASCII シネマエンジン：240×120 文字フレームと決定論的レンダリング |
| [ASCII H3](https://github.com/YanKaFei/ascii-h3-director) | ASCII／キネティックタイポ演出：一行を変形チェーンへコンパイル |
| [2D MV](https://github.com/YanKaFei/2d-limited-mv-studio) | 2D アニメ MV 工房：キャラ画像一枚、曲一本、完成映像 |
| [Virtual Heroine](https://github.com/YanKaFei/virtual-heroine-atlas) | バーチャルヒロイン図鑑：132 名のデザインと拡散の解剖 |
| [Code Animation](https://github.com/YanKaFei/code-animation-design-studio) | コードアニメーション工房：MotionIR → Remotion → MP4 |
| [Kitten Punch](https://github.com/YanKaFei/kitten-punch-screenwriting) | 脚本診断・シナリオ強化：14 段階の証拠ベース QC |

<p align="center"><sub>ビジュアル生態系マトリクス · Visual Ecosystem Matrix</sub></p>
