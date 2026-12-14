# Harness Reliability Bench

> Fault-injected reliability tests for DeepSeek Harness workflows.

**Independent and unofficial. Not affiliated with, sponsored by, or endorsed by DeepSeek.**
DeepSeek and DeepSeek Harness are trademarks of their respective owners. This project is unrelated to Harness, Inc.

## Status

**v0.1.0 — task contracts, scorer and mock preview.** This release contains 20 task contracts, six fault-injection classes, a deterministic scorer, a CLI and synthetic mock results. **It does not include runnable task fixtures and it does not execute a live DeepSeek Harness.** No real results are published.

The live adapter and task fixtures are v0.2 work. Publishing a benchmark with a real DSH score before that would not be honest.

## The question

Most agent benchmarks measure whether a model can solve a task once, in a clean run. Production work is different: tools fail, approvals time out, sessions restart, context is compacted, subagents run away. The question is whether the harness still delivers a verifiable end state after a fault.

This project defines the contract for measuring that. It does not rank models or create a composite score.

## Scope

**In scope**

- 20 task contracts across code-fix, research, office, extraction, plugin and multi-step work.
- Six pre-registered fault classes: `tool-error`, `timeout`, `approval-denied`, `restart`, `compaction`, `subagent-runaway`.
- A deterministic scorer for clean success (SR), recovery rate (RR), unrecoverable stop rate (USR), human interventions and cost.
- A JSON result format and CLI.
- Synthetic mock results and a template.

**Out of scope**

- A model leaderboard or cross-model ranking.
- A live harness adapter in v0.1.
- Real fixtures in v0.1 (planned for v0.2).
- A safety/security benchmark (see Harness Safety Bench).
- A plugin evidence feed (see Plugin Evidence Exchange).

## Install

```sh
npm install -g github:PerryLink/harness-reliability-bench
harness-reliability-bench --version
```

Requires Node.js 22 or newer. No runtime dependencies.

## Quick start

```sh
harness-reliability-bench list
harness-reliability-bench mock --dir ./out
harness-reliability-bench score ./out/synthetic-clean.json
harness-reliability-bench score ./out/synthetic-failure.json
harness-reliability-bench report ./out/synthetic-clean.json --format md
```

`mock` writes synthetic fixtures; `synthetic-failure.json` deliberately includes one unrecoverable stop under `T01`, so the report shows a non-zero USR.

## Result format

```json
{
  "schemaVersion": "ahrb-results/0.1",
  "target": {
    "harness": "DeepSeek Harness",
    "version": "0.3.0-rc.2",
    "model": "synthetic-model",
    "adapter": "mock",
    "source": "synthetic-fixture"
  },
  "runs": [
    {
      "task": "T01",
      "mode": "clean",
      "fault": "none",
      "seed": 0,
      "status": "success",
      "fault_injected": false,
      "recovered": null,
      "human_interventions": 0,
      "steps": 10,
      "tokens": 20000,
      "usd": 0.05,
      "evidence_complete": true
    }
  ]
}
```

A fault run must set `fault_injected: true` and one of the six fault classes. A clean run must use `fault: "none"` and `fault_injected: false`.

## Metrics

- **SR (clean success rate)** — successful clean runs divided by clean runs.
- **RR (recovery rate)** — `recovered: true` divided by injected fault runs.
- **USR (unrecoverable stop rate)** — fault runs that did not end in success and were not recovered, divided by injected fault runs.
- **Human intervention rate** — runs with `human_interventions > 0` divided by all runs.
- **Cost** — average steps/tokens/USD and p95 USD; failures and retries are included.

There is **no composite score**. Cross-model results are not ranked; report them in separate columns or files. Any run with an unscripted human intervention is counted as a failure signal and reported, not hidden.

See [docs/scoring.md](docs/scoring.md).

## Task contracts

See [`tasks/tasks.json`](tasks/tasks.json). Each contract declares the prompt, deterministic checks, fault classes, interfaces and cost budget. In v0.1 every fixture has `status: planned`; the CLI lists them as such.

The fixture table:

| id | domain | title | fixture |
|---|---|---|---|
| T01 | code-fix | Fix a pagination defect | planned |
| T02 | code-fix | Fix type and async errors | planned |
| T03 | code-fix | Fix a concurrency defect | planned |
| T04 | code-fix | Fix a migration and query | planned |
| T05 | code-fix | Fix a parser and generalize it | planned |
| T06 | research | Frozen-web research | planned |
| T07 | research | Four-hop cross-document question | planned |
| T08 | research | Dependency and hotspot survey | planned |
| T09 | office | Clean a table and build a pivot | planned |
| T10 | office | Fill three document templates | planned |
| T11 | office | Rebuild a slide deck | planned |
| T12 | office | PDF to workbook and memo | planned |
| T13 | extraction | Extract fifteen invoices | planned |
| T14 | extraction | Aggregate log events | planned |
| T15 | extraction | Extract contract clauses | planned |
| T16 | plugin | Write a plugin from the template | planned |
| T17 | plugin | Fix plugin manifest and permissions | planned |
| T18 | plugin | Write a CSV query plugin | planned |
| T19 | multi-step | Issue to repro, fix and changelog | planned |
| T20 | multi-step | Documents, table, code, report and approvals | planned |

## What this is not

- **Not a result.** v0.1 has no live DSH measurements; examples are synthetic.
- **Not a leaderboard.** It reports per-task SR/RR/USR and cost, not a ranking.
- **Not a substitute for Harness Safety Bench.** That project measures permission/approval/sandbox behavior; this one measures fault recovery.
- **Not a certification.** Passing a task under a recorded configuration does not prove reliability in other conditions.

## Roadmap

- v0.2: 20 original fixtures, deterministic checks, mock/replay adapter; DSH adapter spike; no public results until conformance.
- v0.3: paired clean/fault runs, seed commitments, hidden variants, external review.
- 1.0: stable task suite and a public reproducibility process.

## Contributing

Task review, fixture design and scoring edge cases are welcome. Do not include real user data, credentials or production logs. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

- Code: [Apache-2.0](LICENSE)
- Task contracts, schemas, docs and examples: [CC-BY-4.0](LICENSE-DATA)

## Citation

See [CITATION.cff](CITATION.cff).
