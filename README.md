# HiSparse｜vLLM-Ascend 技术讲解

[打开翻页演示](https://hyx098130.github.io/vllm-ascend-hisparse-guide/#slide=1)

[查看部署限制专题](https://hyx098130.github.io/vllm-ascend-hisparse-guide/compatibility.html)

用同一 GLM 稀疏注意力层的 Decode 解释主 KV 分层。演示提供开启、关闭路径对照、连续两步的回填示意、回搬行数交互、Ascend PR 报告的实验数据，以及可回到原页的技术明细。

主展示为 `index.html`，技术明细为 `details.html`。站点使用静态 HTML、CSS 和 JavaScript，使用桌面方向键或页面按钮翻页。交互数字为教学示意，实测另附原始来源。

`compatibility.html` 记录 2026 年 12 月 7 日核对的部署边界，区分 v0.34.0rc1 与当日主线，并给出量化、并行、P/D、功能冲突、容量和监控的源码依据。

技术资料见演示中的「资料与源码」。展示组织参考 [CP‑Viz 技术讲解](https://pisceskkk.github.io/CP-Viz/va-onboarding/#slide=1)。
