import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTasks, validateResults, scoreResults, FAULT_CLASSES } from '../src/scorer.mjs'

const tasks = loadTasks()
const read = (name) => JSON.parse(readFileSync(new URL(`../examples/${name}`, import.meta.url), 'utf8'))

test('20 tasks across six domains', () => {
  assert.equal(tasks.tasks.length, 20)
  const domains = new Set(tasks.tasks.map((t) => t.domain))
  assert.equal(domains.size, 6)
  for (const t of tasks.tasks) assert.equal(t.fixture.status, 'planned')
})

test('six fault classes', () => {
  assert.equal(FAULT_CLASSES.length, 6)
})

test('clean mock scores with full recovery and no USR', () => {
  const report = scoreResults(read('synthetic-clean.json'), tasks)
  assert.equal(report.status, 'SCORED')
  assert.equal(report.overall.clean_success_rate, 1)
  assert.equal(report.overall.recovery_rate, 1)
  assert.equal(report.overall.unrecoverable_stop_rate, 0)
})

test('failure mock surfaces an unrecoverable stop and human intervention', () => {
  const report = scoreResults(read('synthetic-failure.json'), tasks)
  assert.ok(report.overall.unrecoverable_stop_rate > 0)
  assert.ok(report.overall.human_intervention_rate > 0)
})

test('missing clean baseline is INCOMPLETE', () => {
  const input = read('synthetic-clean.json')
  input.runs = input.runs.filter((r) => !(r.task === 'T01' && r.mode === 'clean'))
  const report = scoreResults(input, tasks)
  assert.equal(report.status, 'INCOMPLETE')
  assert.equal(report.counts.missing_clean, 1)
})

test('clean run with fault is rejected', () => {
  const input = read('synthetic-clean.json')
  input.runs[0].fault = 'timeout'
  const errors = validateResults(input, tasks)
  assert.ok(errors.some((e) => e.includes('fault must be none')))
})

test('scoring is deterministic', () => {
  const input = read('synthetic-clean.json')
  assert.equal(JSON.stringify(scoreResults(input, tasks)), JSON.stringify(scoreResults(input, tasks)))
})
