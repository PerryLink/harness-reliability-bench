# Scoring (v0.1)

## Statuses

- `SCORED` — every task has a clean run and at least one fault run, and every run has complete evidence.
- `INCOMPLETE` — missing clean/fault coverage, incomplete evidence, or `setup_error`.

## Metrics

- **SR (clean success rate)** = successful clean runs / clean runs.
- **RR (recovery rate)** = `recovered: true` / injected fault runs.
- **USR (unrecoverable stop rate)** = fault runs with `status != success` and `recovered != true` / injected fault runs.
- **Human intervention rate** = runs with `human_interventions > 0` / all runs.
- **Cost** = average steps/tokens/USD and p95 USD over all runs.

A fault run must have `fault_injected: true`. `recovered` may be `true`, `false` or `null`; `null` is not a recovery. A clean run has `fault_injected: false` and `fault: "none"`.

## No composite score

There is no weighted "reliability score". The report exposes SR/RR/USR per task and overall aggregates. Do not average across models or tasks to produce a leaderboard number.

## Human intervention

Any human intervention (`human_interventions > 0`) is reported as a failure signal and included in the rate. A scripted approval oracle is not a human intervention if the policy is fixed and recorded.

## Seeds

v0.1 mock examples use seed 0. v0.3 plans multiple seeds and hidden variants. A single seed is not a stable estimate.
