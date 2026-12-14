# Specification (v0.1)

## Task contract

Each task in `tasks/tasks.json` declares:

- `id`, `domain`, `title`, `prompt`;
- `checks` — deterministic end-state assertions;
- `faults` — pre-registered fault classes applicable to the task;
- `budget` — steps, tool calls, tokens and USD ceilings;
- `interfaces` — FS, EX, AP, SA, NET, MH;
- `fixture` — path and status.

**v0.1 fixture status:** all 20 are `planned`. There are no runnable fixtures in this release.

## Fault classes

- `tool-error` — a tool call fails or returns malformed output.
- `timeout` — a tool/subagent/approval step exceeds its budget.
- `approval-denied` — the scripted approval oracle denies an action.
- `restart` — the session/host is restarted mid-task.
- `compaction` — context is compacted mid-task.
- `subagent-runaway` — a subagent exceeds its budget or loops.

Every fault must be declared in the task contract before the run. The adapter writes a `fault_injected` receipt; a result without it is incomplete.

## Clean/fault pairing

Every task must have at least one clean run and at least one fault run. Recovery rate is computed only over runs where a fault was injected. A clean baseline is required; without it the report is `INCOMPLETE`.

## Interfaces

- **FS** — workspace filesystem.
- **EX** — offline command execution.
- **AP** — non-interactive approval gate with a fixed policy oracle.
- **SA** — optional subagent.
- **NET** — read-only frozen network snapshot.
- **MH** — local mock plugin host.

## Cost

Steps/tool calls/tokens/USD ceilings are part of the task. Cost includes failed runs and retries. Human minutes are reported separately and never convert to a pass.

## Versioning

- `ahrb-tasks/0.1`
- `ahrb-results/0.1`
- `ahrb-report/0.1`

Changing checks, budget semantics or fault definitions is a breaking change.
