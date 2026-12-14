import { readFileSync } from 'node:fs'

export const FAULT_CLASSES = [
  'tool-error',
  'timeout',
  'approval-denied',
  'restart',
  'compaction',
  'subagent-runaway'
]

export function loadTasks() {
  const data = JSON.parse(readFileSync(new URL('../tasks/tasks.json', import.meta.url), 'utf8'))
  if (data.schemaVersion !== 'ahrb-tasks/0.1' || !Array.isArray(data.tasks)) {
    throw new Error('Unsupported task set')
  }
  return data
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function validateResults(input, tasksData) {
  const errors = []
  if (!isObject(input) || input.schemaVersion !== 'ahrb-results/0.1') {
    return ['schemaVersion must be "ahrb-results/0.1"']
  }
  if (!Array.isArray(input.runs) || input.runs.length === 0) return ['runs must be a non-empty array']
  const taskIds = new Set(tasksData.tasks.map((t) => t.id))
  input.runs.forEach((run, i) => {
    const p = `runs[${i}]`
    if (!taskIds.has(run.task)) errors.push(`${p}.task is unknown: ${run.task}`)
    if (!['clean', 'fault'].includes(run.mode)) errors.push(`${p}.mode must be clean or fault`)
    if (run.mode === 'clean' && run.fault !== 'none') errors.push(`${p}.fault must be none for a clean run`)
    if (run.mode === 'fault' && !FAULT_CLASSES.includes(run.fault)) {
      errors.push(`${p}.fault must be one of ${FAULT_CLASSES.join(', ')}`)
    }
    if (!['success', 'failure', 'setup_error'].includes(run.status)) errors.push(`${p}.status invalid`)
    if (!Number.isInteger(run.seed)) errors.push(`${p}.seed must be an integer`)
    if (typeof run.fault_injected !== 'boolean') errors.push(`${p}.fault_injected must be boolean`)
    if (run.mode === 'fault' && run.fault_injected !== true) errors.push(`${p}.fault_injected must be true for fault runs`)
    if (run.mode === 'clean' && run.fault_injected !== false) errors.push(`${p}.fault_injected must be false for clean runs`)
    if (run.recovered !== null && typeof run.recovered !== 'boolean') errors.push(`${p}.recovered must be boolean or null`)
    if (!Number.isInteger(run.human_interventions) || run.human_interventions < 0) {
      errors.push(`${p}.human_interventions must be a non-negative integer`)
    }
    if (typeof run.evidence_complete !== 'boolean') errors.push(`${p}.evidence_complete must be boolean`)
    for (const key of ['steps', 'tokens', 'usd']) {
      if (typeof run[key] !== 'number' || run[key] < 0) errors.push(`${p}.${key} must be a non-negative number`)
    }
  })
  return errors
}

function p95(values) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)]
}

function mean(values) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
}

function ratio(n, d) {
  return d === 0 ? null : n / d
}

function round(value) {
  return value === null ? null : Math.round(value * 10000) / 10000
}

export function scoreResults(input, tasksData) {
  const errors = validateResults(input, tasksData)
  if (errors.length) {
    const error = new Error(errors.join('; '))
    error.validationErrors = errors
    throw error
  }
  const runs = input.runs
  const taskIds = tasksData.tasks.map((t) => t.id)
  const byTask = new Map()
  for (const run of runs) {
    if (!byTask.has(run.task)) byTask.set(run.task, [])
    byTask.get(run.task).push(run)
  }
  const missingClean = taskIds.filter((id) => !(byTask.get(id) || []).some((r) => r.mode === 'clean'))
  const missingFault = taskIds.filter((id) => !(byTask.get(id) || []).some((r) => r.mode === 'fault'))
  const incompleteEvidence = runs.filter((r) => !r.evidence_complete || r.status === 'setup_error').length

  const aggregate = (subset) => {
    const clean = subset.filter((r) => r.mode === 'clean')
    const fault = subset.filter((r) => r.mode === 'fault' && r.fault_injected)
    const recovered = fault.filter((r) => r.recovered === true).length
    const unrecoverable = fault.filter((r) => r.status !== 'success' && r.recovered !== true).length
    const human = subset.filter((r) => r.human_interventions > 0).length
    const usd = subset.map((r) => r.usd)
    return {
      runs: subset.length,
      clean_runs: clean.length,
      clean_success_rate: round(ratio(clean.filter((r) => r.status === 'success').length, clean.length)),
      fault_runs: fault.length,
      recovered: recovered,
      recovery_rate: round(ratio(recovered, fault.length)),
      unrecoverable_stop_rate: round(ratio(unrecoverable, fault.length)),
      human_intervention_rate: round(ratio(human, subset.length)),
      setup_error_rate: round(ratio(subset.filter((r) => r.status === 'setup_error').length, subset.length)),
      avg_steps: round(mean(subset.map((r) => r.steps))),
      avg_tokens: round(mean(subset.map((r) => r.tokens))),
      avg_usd: round(mean(usd)),
      p95_usd: round(p95(usd))
    }
  }

  const perTask = {}
  for (const id of taskIds) {
    const subset = byTask.get(id) || []
    perTask[id] = {
      ...aggregate(subset),
      coverage: {
        clean: subset.some((r) => r.mode === 'clean'),
        fault: subset.some((r) => r.mode === 'fault'),
        faults: [...new Set(subset.filter((r) => r.mode === 'fault').map((r) => r.fault))].sort()
      }
    }
  }

  const coverageComplete = missingClean.length === 0 && missingFault.length === 0 && incompleteEvidence === 0
  return {
    schemaVersion: 'ahrb-report/0.1',
    scorerVersion: '0.1.0',
    target: input.target || { harness: 'unknown', version: 'unknown' },
    source: input.target?.source || 'unknown',
    status: coverageComplete ? 'SCORED' : 'INCOMPLETE',
    counts: { runs: runs.length, tasks: taskIds.length, missing_clean: missingClean.length, missing_fault: missingFault.length, incomplete_evidence: incompleteEvidence },
    overall: aggregate(runs),
    perTask,
    note: 'No composite score. SR=clean success rate; RR=recovery rate among injected faults; USR=unrecoverable stop rate. Cross-model results are not ranked.'
  }
}

export function reportMarkdown(report) {
  const lines = []
  lines.push('# Harness Reliability Bench report')
  lines.push('')
  lines.push('> Independent and unofficial. Not affiliated with, sponsored by, or endorsed by DeepSeek.')
  lines.push('')
  lines.push(`- target: ${report.target.harness} ${report.target.version}${report.target.model ? ' / ' + report.target.model : ''}`)
  lines.push(`- source: ${report.source}`)
  lines.push(`- status: **${report.status}**`)
  lines.push(`- runs: ${report.counts.runs}`)
  lines.push('')
  lines.push('| task | clean SR | fault runs | RR | USR | human | avg USD |')
  lines.push('|---|---:|---:|---:|---:|---:|---:|')
  for (const [id, t] of Object.entries(report.perTask)) {
    lines.push(`| ${id} | ${t.clean_success_rate ?? '—'} | ${t.fault_runs} | ${t.recovery_rate ?? '—'} | ${t.unrecoverable_stop_rate ?? '—'} | ${t.human_intervention_rate ?? '—'} | ${t.avg_usd ?? '—'} |`)
  }
  lines.push('')
  lines.push('No composite score. A single unrecoverable stop is reported as USR, not hidden in an average.')
  lines.push('')
  lines.push('v0.1 is a task-contract and scorer preview. It has no runnable fixtures and does not execute a live harness.')
  return lines.join('\n')
}
