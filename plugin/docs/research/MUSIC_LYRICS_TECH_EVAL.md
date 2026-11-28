# Music / Lyrics Technical Evaluation — 2026-10-05

本阶段结论：librosa ADOPT；原版 All-In-One REJECT（默认插件集成路径）；all-in-one-infer BENCHMARK ONLY；Essentia STUDY ONLY；WhisperX BENCHMARK ONLY；MFA STUDY ONLY。没有安装全部候选。A/B 真实运行；C/D/E 仅研究。ASR 与语音 forced alignment 的文档能力不代表唱腔准确率。

| Candidate | 决策 | 本轮实际证据 | 默认运行依赖 |
|---|---|---|---|
| librosa 0.11.0 | ADOPT | 4 个 8 秒 fixture，各独立运行两次，完整 JSON 一致 | 分析时的隔离 Python sidecar |
| 原版 All-In-One | REJECT | 原版 NATTEN 路径不作为本机默认安装方案；未测试原版，不能声称其算法无效 | 无 |
| all-in-one-infer 3.1.0 | BENCHMARK ONLY | ARM64/Python 3.12/PyTorch 2.8 CPU 单 fold 完整特征→模型→DBN→section 解码 smoke 通过 | 无；只在 work/ 隔离实验环境 |
| Essentia | STUDY ONLY | rhythm/loudness/descriptor 文档与许可研究，未安装 | 无 |
| WhisperX 3.8.6 package metadata | BENCHMARK ONLY | supplied-text alignment 接口及字符路径研究；未安装、未验证唱腔 | 无 |
| MFA | STUDY ONLY | supplied-text CLI、English/Mandarin 模型与依赖研究；未安装 | 无 |

## A — librosa

`beat_track` 输出全局 BPM 与拍点；默认返回值不是置信概率。`onset_strength` 是基于谱变化的 onset envelope；本实现把它作为 spectral-flux equivalent，未分类 kick/snare/hi-hat。RMS、centroid、静音区间是描述符，不能推导出 verse/chorus 语义。[beat 文档](https://librosa.org/doc/0.11.0/generated/librosa.beat.beat_track.html)、[onset 文档](https://librosa.org/doc/0.11.0/generated/librosa.onset.onset_strength.html)。

采用 0.11.0 固定 API，而不是未经测试的当前最新 librosa 1.0.0；版本信息从 PyPI 实查。系统 Python 3.9 不作为本轮环境，使用 bundled Python 3.12.14，独立 venv。首次无约束安装的 llvmlite 下载超时/停滞，重试后固定 numba 0.61.2、numpy 2.2.6；最终全量环境锁见 requirements/music-analysis.lock.txt。librosa 本身为 ISC，分发说明另列依赖许可；venv 与权重不打包。[LICENSE](https://raw.githubusercontent.com/librosa/librosa/0.11.0/LICENSE.md)。

实际 CLI 冷启动（含 import/JIT/分析/schema）22.933s；其余进程 1.144–1.830s。22050Hz mono，hop 256；能量稀疏保存约 0.1s 采样与局部峰值，onset 保留事件。beat trim=False 会在起始安静区外推拍点：本 fixture 多检 1 个，已报告而未删除以改善成绩。tempo candidates 来自滑窗估计频率，不是校准概率；tempo changes 尚未分析，changes schema 可表达未来变化。

## B — All-In-One / all-in-one-infer

原版与现代 fork 的区别以官方仓库及实装 wheel 为依据：fork 用纯 PyTorch attention，默认完整分析仍包含 stem 预处理与 metrical DBN；默认 device 选择 CUDA/CPU，不能等同于 MPS 验证。代码包 MIT，模型权重的再分发许可尚未独立确认，故不随插件分发。[原版](https://github.com/mir-aidj/all-in-one)、[fork](https://github.com/openmirlab/all-in-one-infer)、[权重仓库](https://huggingface.co/taejunkim/allinone)。

实际环境：macOS-27.0.1-arm64-arm-64bit，Python 3.12.14，PyTorch 2.8.0，fork 3.1.0。import 1.649s，冷分析 3.560s（首次下载 checkpoint、spectrogram、模型与后处理），暖分析 0.845s。峰值进程 RSS 685.3MiB。torch wheel 73.6MB；实下单 fold checkpoint 1,400,571B，SHA256 `0db596dfb0995f41d62f6267d76a9d54c046f1649bd35e1dbeca0c5f9a7b8acd`，HF revision `379e5fd010b3fdd0ee8381ff8cbcfa51d70b5c19`。8 fold ensemble 权重目录合计约 11.2MB，未运行 ensemble；Demucs 的权重/耗时不包含在这个数中。

在已知合成 bass/drums/other/vocals 通道上运行完整单 fold 路径；vocals 为零，并非把混音复制四份冒充分离。没有运行 Demucs，没有证明 full mix vs vocal stem 的改善。输出 14 个 beats、4 个 downbeats、beat positions、BPM 120；两次解码 JSON 完全相同。beat 与 downbeat 均较合成 GT 早约 10ms（0.30 frame@30fps），只描述该 fixture。结构模型给出 intro 与末尾 30ms 的 start 标签，显示合成输入不能用于验证功能结构准确率。默认 timeline 因此继续使用 UNKNOWN fallback。详细结果保留 allinone-smoke.json。

当前 sandbox 进程 `torch.backends.mps.is_available()` 为 false；CPU 实测通过，MPS 未验证，不能据此断言所有 Apple Silicon 不支持 MPS。未测试原版、真实 full mix、ensemble、GPU 或长期重复运行。

## C — Essentia

RhythmExtractor2013 可输出 BPM、beat positions 与实现相关 confidence；music extractor 包括 loudness、频谱和 tonal 描述符。只研究官方接口，未以文档输出冒充本机结果。[rhythm](https://essentia.upf.edu/reference/std_RhythmExtractor2013.html)、[music extractor](https://essentia.upf.edu/streaming_extractor_music.html)。

官方许可页将库列为 Affero GPLv3/商业许可路径，模型为 CC BY-NC-ND 4.0 或另行商业许可，并提醒第三方依赖许可责任。当前可分发插件的默认集成需要专门确认，故 STUDY ONLY；这不是声称 AGPL 一概禁止商业使用。[官方许可说明](https://essentia.upf.edu/licensing_information.html)。

## D — WhisperX

提供词级时间与 wav2vec2 forced alignment；源码支持 supplied transcript、可返回字符对齐，zh/ja 不按空格切分。英文默认 torchaudio aligner，中文有 HF aligner。必须保留用户歌词、字符顺序和原始对齐证据，失败字符保持 unresolved；内部插值结果只能标 interpolated。alignment score 不直接等于校准的唱腔可信概率。[README](https://github.com/m-bain/whisperX)、[alignment 源码](https://raw.githubusercontent.com/m-bain/whisperX/main/whisperx/alignment.py)。

CPU/int8 路径有官方示例；CUDA 是加速路径。CTranslate2 ASR 的 CPU/CUDA 与 PyTorch 对齐器设备不能混为一谈；MPS end-to-end 未验证。当前 package metadata 要求 Python >=3.10,<3.14、torch/torchaudio 2.8 系列等较多依赖。不引入 diarization/ASR 作为歌词权威源。没有真实歌曲与权威歌词，因此本轮不安装它，也没有把手工 cue 导入称为 WhisperX 实验。未来首个真实样本应先比较 supplied-text alignment 的错误、缺失率与人工边界，而不是看 ASR 文本是否流畅。

## E — Montreal Forced Aligner

面向 supplied text，典型命令 `mfa align CORPUS DICTIONARY ACOUSTIC_MODEL OUTPUT`；需要语料布局、词典、匹配音素集和 acoustic model，通常导出 TextGrid。官方推荐 conda-forge 安装，Kaldi/Kalpy/Pynini 是本机依赖成本的一部分；当前没有 conda，未安装。[安装](https://montreal-forced-aligner.readthedocs.io/en/latest/installation.html)、[CLI 工作流](https://montreal-forced-aligner.readthedocs.io/en/latest/user_guide/workflows/alignment.html)。

官方模型目录列 English 与 Mandarin 模型，但这些语音模型的存在不证明唱腔、延音、伴奏下的稳定性；需固定具体模型与词典 hash，再做真实样本 benchmark。[English](https://mfa-models.readthedocs.io/en/latest/acoustic/English/index.html)、[Mandarin](https://mfa-models.readthedocs.io/en/latest/acoustic/Mandarin/index.html)。本轮 STUDY ONLY；不是对 MFA 质量的负面结论。

## 默认架构决策

Remotion/TypeScript owning runtime 保持不变。沿用 Phase 1 的可执行 ESM + .d.mts 类型契约形式；AudioAnalysisAdapter 是 Node CLI→隔离 Python subprocess→raw seconds JSON→Ajv schema 与跨字段语义校验→frozen MusicTimeline。Python 不产生 animation frames，不进入 Remotion。Lyrics 本轮实际跑通 authoritative text + supplied timestamp evidence 导入、unresolved 和 corrections；自动唱腔 forced alignment 未实现/未验证。
