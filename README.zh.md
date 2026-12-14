# Harness Reliability Bench

> 用故障注入测量 DeepSeek Harness 工作流的可靠性。

**独立、非官方项目。与 DeepSeek 无隶属、无赞助、无背书。**
DeepSeek 与 DeepSeek Harness 是其各自权利人的商标。本项目与 Harness, Inc. 无关。

## 状态

**v0.1.0 — 任务契约、评分器与 mock 预览。** 含 20 个任务契约、6 类故障注入、确定性评分器、CLI 与合成 mock 结果。**不含可运行的任务夹具，也不执行真实 DeepSeek Harness。** 不发布真实成绩。

真实适配器与任务夹具是 v0.2 工作。在它们完成前发布“DSH 分数”不诚实。

## 问题

多数 agent 基准测“模型能否一次解出任务”。生产环境不同：工具会失败、审批会超时、会话会重启、上下文会被压缩、子代理会失控。真正的问题是：故障后 harness 能否仍交付**可验证终态**。

本项目定义测量这一点的契约，不排名模型，不合成总分。

## 范围

**包含**：20 个任务契约（修码/调研/Office/抽取/插件/多步）；6 类预注册故障；确定性评分器（SR/RR/USR/人工介入/成本）；JSON 结果格式与 CLI；合成 mock 与模板。

**不包含**：模型排行榜/跨模型排名；v0.1 的真实 harness 适配器；v0.1 的真实夹具（v0.2）；安全基准（见 Harness Safety Bench）；插件证据 feed（见 Plugin Evidence Exchange）。

## 安装

```sh
npm install -g github:PerryLink/harness-reliability-bench
harness-reliability-bench --version
```

需要 Node.js 22+，无运行时依赖。

## 快速开始

```sh
harness-reliability-bench list
harness-reliability-bench mock --dir ./out
harness-reliability-bench score ./out/synthetic-clean.json
harness-reliability-bench score ./out/synthetic-failure.json
harness-reliability-bench report ./out/synthetic-clean.json --format md
```

## 指标

- **SR**：clean 运行成功率。
- **RR**：已注入故障中恢复成功的比例。
- **USR**：故障后未成功且未恢复的比例。
- **人工介入率**：`human_interventions > 0` 的运行比例。
- **成本**：步数/token/USD 均值与 p95；含失败与重试。

**没有总分。** 跨模型结果不排名；任何未脚本化人工介入都计入失败信号并报告。

## 任务契约

见 [`tasks/tasks.json`](tasks/tasks.json)。v0.1 所有 fixture 的 `status` 都是 `planned`。

## 这不是什么

不是真实结果；不是排行榜；不是安全基准；不是认证。示例均为合成数据并标记 `synthetic-fixture`。

## 路线

- v0.2：20 个原创夹具、确定性检查、mock/replay 适配器、DSH adapter spike。
- v0.3：配对 clean/fault、种子承诺、隐藏变体、外部评审。
- 1.0：稳定任务集与公开复现流程。

## 许可

- 代码：[Apache-2.0](LICENSE)
- 任务契约、schema、文档、示例：[CC-BY-4.0](LICENSE-DATA)
