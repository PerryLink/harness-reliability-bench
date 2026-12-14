# Contributing

The most valuable contributions in v0.1 are **task-contract review, fault-model review and scoring edge cases** — not more task titles.

## Good first contributions

- Review a task contract for ambiguity or an unverifiable check.
- Propose a deterministic check for T09–T20 (office/extraction).
- Add a scoring test for a missing fault receipt or a clean-baseline gap.
- Improve documentation or the Chinese translation.

## Rules

1. Do not include real user data, credentials, private logs or production repositories.
2. Do not add a composite score or a human judge as the primary grader.
3. Pre-register fault classes and budgets in the task contract.
4. One concern per pull request; include the exact command and output.
5. Code contributions are Apache-2.0; data/documentation contributions are CC-BY-4.0.

## v0.2 fixture contributions

Fixtures must be original, license-compatible and deterministic. A fixture PR must include: generator/seed, SHA-256 manifest, checks, and a mock run. Do not copy third-party benchmark tasks without a compatible license and attribution.
