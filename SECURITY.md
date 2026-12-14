# Security policy

This benchmark does not execute a live harness in v0.1 and contains no real credentials or production data.

- A problem in **DeepSeek Harness**: use DeepSeek's own security/contact channel when available.
- A problem in **this project** (unsafe fixture, scoring bug that hides a failure, leaked data): open a GitHub Security Advisory on this repository.
- Do not open a public issue with a working exploit or a real secret.

## Rules

- Synthetic fixtures only; fake credentials and local mocks.
- No real user data, private sessions or production logs.
- If a fixture could cause harm outside a disposable environment, do not publish it.
- This project is independent and unofficial; it is not a certification or an official disclosure channel.
