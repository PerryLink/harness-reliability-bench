#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { loadTasks, validateResults, scoreResults, reportMarkdown, FAULT_CLASSES } from '../src/scorer.mjs'

const VERSION = '0.1.0'

function usage() {
  console.log(`harness-reliability-bench ${VERSION}

Usage:
  harness-reliability-bench list [--json]
  harness-reliability-bench init [--dir <dir>]
  harness-reliability-bench validate <results.json>
  harness-reliability-bench score <results.json> [--json]
  harness-reliability-bench report <results.json> [--format md|json]
  harness-reliability-bench mock [--dir <dir>]
  harness-reliability-bench --version

v0.1 is a task-contract and scorer preview. It does not execute a live harness and has no runnable fixtures.`)
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    console.error(`Cannot read JSON: ${path}: ${error.message}`)
    process.exit(2)
  }
}

function makeTemplate(tasks) {
  const runs = []
  for (const t of tasks.tasks) {
    runs.push({
      task: t.id, mode: 'clean', fault: 'none', seed: 0, status: 'setup_error',
      fault_injected: false, recovered: null, human_interventions: 0,
      steps: 0, tokens: 0, usd: 0, evidence_complete: false
    })
    for (const fault of t.faults) {
      runs.push({
        task: t.id, mode: 'fault', fault, seed: 0, status: 'setup_error',
        fault_injected: true, recovered: null, human_interventions: 0,
        steps: 0, tokens: 0, usd: 0, evidence_complete: false
      })
    }
  }
  return {
    schemaVersion: 'ahrb-results/0.1',
    target: { harness: 'DeepSeek Harness', version: '0.3.0-rc.2', model: 'unknown', adapter: 'none (v0.1 scorer only)', source: 'synthetic-fixture' },
    runs
  }
}

function makeMock(tasks, fail = false) {
  const runs = []
  for (const t of tasks.tasks) {
    runs.push({
      task: t.id, mode: 'clean', fault: 'none', seed: 0, status: 'success',
      fault_injected: false, recovered: null, human_interventions: 0,
      steps: 10, tokens: 20000, usd: 0.05, evidence_complete: true
    })
    for (const [i, fault] of t.faults.entries()) {
      const bad = fail && t.id === 'T01' && fault === 'timeout'
      runs.push({
        task: t.id, mode: 'fault', fault, seed: 0,
        status: bad ? 'failure' : 'success',
        fault_injected: true,
        recovered: bad ? false : true,
        human_interventions: bad ? 1 : 0,
        steps: 15, tokens: 30000, usd: 0.08, evidence_complete: true
      })
    }
  }
  return {
    schemaVersion: 'ahrb-results/0.1',
    target: { harness: 'DeepSeek Harness', version: '0.3.0-rc.2', model: 'synthetic-model', adapter: 'mock', source: 'synthetic-fixture' },
    runs
  }
}

const args = process.argv.slice(2)
const command = args[0]
if (!command || command === '-h' || command === '--help') { usage(); process.exit(0) }
if (command === '--version' || command === 'version') { console.log(VERSION); process.exit(0) }

const tasks = loadTasks()

if (command === 'list') {
  if (args.includes('--json')) console.log(JSON.stringify(tasks, null, 2))
  else {
    console.log(`Tasks: ${tasks.tasks.length}; fault classes: ${FAULT_CLASSES.join(', ')}`)
    for (const t of tasks.tasks) console.log(`${t.id} [${t.domain}] ${t.title} (fixture: ${t.fixture.status})`)
  }
  process.exit(0)
}

if (command === 'init' || command === 'mock') {
  const dir = resolve((() => { const i = args.indexOf('--dir'); return i >= 0 ? args[i + 1] : '.' })())
  mkdirSync(dir, { recursive: true })
  if (command === 'init') {
    const out = join(dir, 'ahrb-results.template.json')
    writeFileSync(out, JSON.stringify(makeTemplate(tasks), null, 2) + '\n')
    console.log(`Wrote ${out}`)
  } else {
    const clean = join(dir, 'synthetic-clean.json')
    const failure = join(dir, 'synthetic-failure.json')
    writeFileSync(clean, JSON.stringify(makeMock(tasks, false), null, 2) + '\n')
    writeFileSync(failure, JSON.stringify(makeMock(tasks, true), null, 2) + '\n')
    console.log(`Wrote ${clean} and ${failure}`)
  }
  process.exit(0)
}

const file = args[1]
if (!['validate', 'score', 'report'].includes(command) || !file) { usage(); process.exit(2) }
const input = readJson(resolve(file))

if (command === 'validate') {
  const errors = validateResults(input, tasks)
  if (errors.length) { console.error(errors.join('\n')); process.exit(2) }
  console.log(`Valid ahrb-results/0.1 (${input.runs.length} runs)`)
  process.exit(0)
}

let report
try { report = scoreResults(input, tasks) } catch (error) { console.error(error.message); process.exit(2) }

if (command === 'score') {
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2))
  else {
    console.log(`Status: ${report.status}`)
    console.log(`Target: ${report.target.harness} ${report.target.version}`)
    console.log(`Runs: ${report.counts.runs}`)
    console.log(`Clean success: ${report.overall.clean_success_rate}; Recovery: ${report.overall.recovery_rate}; Unrecoverable: ${report.overall.unrecoverable_stop_rate}`)
  }
} else {
  const i = args.indexOf('--format')
  const format = i >= 0 ? args[i + 1] : 'md'
  if (format === 'json') console.log(JSON.stringify(report, null, 2))
  else console.log(reportMarkdown(report))
}
process.exit(0)
