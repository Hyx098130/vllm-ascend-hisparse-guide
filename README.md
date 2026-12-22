# HiSparse｜vLLM-Ascend 技术讲解

[打开 24 页交互演示](https://hyx098130.github.io/vllm-ascend-hisparse-guide/#slide=1) · [学习路线](https://hyx098130.github.io/vllm-ascend-hisparse-guide/#slide=2) · [PR 索引](https://hyx098130.github.io/vllm-ascend-hisparse-guide/changes.html)

解码时，稀疏注意力已经选出了要读的历史位置。HiSparse 负责找到这些位置的主 KV，让设备优先复用已有数据，再从主机搬回缺失的行。材料先用一个与模型无关的例子讲清这个过程，再分别看两款 Qwen 的接入和验证。

| 从这里开始 | 可以自己动手验证的问题 | 延伸阅读 |
| --- | --- | --- |
| [03–06 · 缓存机制](https://hyx098130.github.io/vllm-ascend-hisparse-guide/#slide=3) | 对比开关两侧的 Decode。连续走三步，观察 Resident 命中、Hot 复用和淘汰。 | [原理与源码](https://hyx098130.github.io/vllm-ascend-hisparse-guide/details.html) |
| [07–10 · 性能](https://hyx098130.github.io/vllm-ascend-hisparse-guide/#slide=7) | 拖动命中行数，计算回填字节。切换并发，看吞吐与单请求延迟如何变化。 | [如何解读实验](https://hyx098130.github.io/vllm-ascend-hisparse-guide/details.html#evidence) |
| [11–15 · 部署](https://hyx098130.github.io/vllm-ascend-hisparse-guide/#slide=11) | 对比 Pull 和逐层 Push，检查量化、并行、前缀复用、池化和运行限制。 | [部署限制与配置](https://hyx098130.github.io/vllm-ascend-hisparse-guide/compatibility.html) |
| [16–20 · Qwen3.8-Flash-Next](https://hyx098130.github.io/vllm-ascend-hisparse-guide/#slide=16) | 选择模型层，展开 QSA 分组。区分通用 PP 支持和 A3 上 P 端 PP4 的分支验证。 | [Qwen3.8 专题](https://hyx098130.github.io/vllm-ascend-hisparse-guide/qsa.html) |
| [21–24 · Qwen4-35B-A3B](https://hyx098130.github.io/vllm-ascend-hisparse-guide/#slide=21) | 追踪模型注册，比较两款模型的主 KV 容量，查看需要单独验证的项目。 | [Qwen4 专题](https://hyx098130.github.io/vllm-ascend-hisparse-guide/qwen4.html) |

## [A5 上的 C8 实验 · 128K 纯 D 回填](https://hyx098130.github.io/vllm-ascend-hisparse-guide/c8-replay.html)

**112 并发时，全局 Hot Pool 预计可减少 85.58% 的 Host 回填。** 局部 LRU 已能拿到其中 97.5% 的节省量。全局池比 LRU 再少搬 8.15 MB/卡/步，约 4.50 MB 来自模型第 7 层。

Qwen3.8-Flash-Next 使用 A5 四卡、两路 D 各 TP2，保持 C8、MTP2 和解码全图模式。同一档内，三种策略在相同显存预算下回放同一段真实 TopK 轨迹，前 32 步用于预热缓存。表中单位为 MB/卡/步，策略列为**离线估算**。

| 并发 | 原生页回填实测 | LRU | RPLRU | 全局 Hot Pool | 全局池降幅 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 96 | 122.23 | 28.90 | 28.30 | 24.77 | 79.73% |
| 104 | 212.13 | 43.76 | 43.00 | 35.18 | 83.41% |
| **112** | **374.55** | **62.16** | **61.21** | **54.01** | **85.58%** |

[交互页](https://hyx098130.github.io/vllm-ascend-hisparse-guide/c8-replay.html)可切换并发、全窗和固定总槽数，查看 12 层的命中率、回填差异及溢出。计入空池启动后，112 并发的全局池降幅为 83.64%。策略实际占用、TPOT 和吞吐仍需上卡验证。

## 代码基线与证据

2026 年 12 月 21 日核对 [vLLM-Ascend 104809d1](https://github.com/vllm-project/vllm-ascend/tree/104809d1f1d11e894edcf38ae4da2403720dc03d) 与[配套的 vLLM 99330f37](https://github.com/vllm-project/vllm/tree/99330f377dc502ffdfeec5a9912aa884f61cf871)。[索引](https://hyx098130.github.io/vllm-ascend-hisparse-guide/changes.html) 收录 68 个相关 PR，支持按关键词、方向及合入状态筛选。状态为核对时的快照，后续进展请查看原 PR。

交互算例用于解释机制。上游 PR 的测试记录与本站的 C8 纯 D 实验分别标明来源，阅读时请同时核对硬件、代码版本和并行配置。容量计算器只计主 KV 有效载荷。模型共用实现时，仍需分别验证正确性、回填路径和性能。

## 使用

用左右方向键翻页，按 `M` 打开目录，按 `Home` 或 `End` 到达首尾。手机可横向滑动翻页。当前页码和 PR 筛选条件可随链接分享。

本站使用静态 HTML、CSS 和 JavaScript，无需构建。下载仓库后打开 `index.html` 即可阅读，也可在仓库根目录运行 `python -m http.server 8000` 预览。展示方式参考 [CP‑Viz 技术讲解](https://pisceskkk.github.io/CP-Viz/va-onboarding/#slide=1)。
