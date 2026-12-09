import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import ApplicationExitReporter from './application-exit-reporter.mjs'

// Fixed synthetic record controls, not raw child/OS observations. Live CLI runs are separate.
const target = fileURLToPath(new URL('./capability-http-server.mjs', import.meta.url))
const targetSha = '3975ddaab582a89186da921f109018563adb9db789d7702d464b66605b8defd8'
function sample(caseId = 'ready_and_expected_shutdown') {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'de-quality-s052-reporter-')))
  const identity = { run_root: root, case_id: caseId, fixed_target_path: target,
    fixed_target_sha256: targetSha, observer_pid: 10001, child_pid: 10002 }
  const start = { schema_version: 's052_direct_child_start.v1', ...identity }
  const terminal = { schema_version: 's052_direct_child_terminal.v1', ...identity,
    spawn_error: null, exit_observed: true, actual_code: 0, actual_signal: null,
    close_observed: true, close_code: 0, close_signal: null,
    termination_signal_observations: ['SIGTERM'] }
  const write = (name, value) => writeFileSync(join(root, name), JSON.stringify(value), { mode: 0o600 })
  const run = (status = 'passed') => new ApplicationExitReporter({ root, caseId }).onEnd({ status })
  return { root, start, terminal, write, run,
    prepare() { write('application-start.json', start); write('application-terminal.json', terminal) },
    result() { return JSON.parse(readFileSync(join(root, 'application-gate.json'), 'utf8')) },
    cleanup() { rmSync(root, { recursive: true, force: true }) } }
}

test('EXIT-C: direct-child zero after TERM is accepted without a full-group claim', () => {
  const s = sample()
  try {
    s.prepare()
    assert.deepEqual(s.run(), { status: 'passed' })
    const result = s.result()
    assert.equal(result.actual_code, 0)
    assert.equal(result.full_group_cleanup, 'Unknown')
    assert.equal(result.TERM_sender_identity, 'not_independently_proven')
    assert.equal(result.cleanup_observation, 'direct_child_closed_only')
    assert.equal(result.application_outcome, 'expected_stop_observed')
    assert.deepEqual(s.run(), { status: 'failed' }, 'result cannot overwrite a prior result')
    assert.equal(s.result().final_status, 'passed', 'first result bytes are preserved')
  } finally { s.cleanup() }
})

for (const status of ['failed', 'timedout', 'interrupted']) {
  test(`EXIT-E: application zero cannot replace standard ${status}`, () => {
    const s = sample()
    try {
      s.prepare()
      assert.deepEqual(s.run(status), { status })
      assert.equal(s.result().standard_original_status, status)
      assert.equal(s.result().final_status, status)
      assert.equal(s.result().actual_code, 0)
    } finally { s.cleanup() }
  })
}

const invalid = {
  missing_terminal: s => { s.write('application-start.json', s.start) },
  missing_start: s => { s.write('application-terminal.json', s.terminal) },
  malformed_json: s => { s.prepare(); writeFileSync(join(s.root, 'application-terminal.json'), '{bad') },
  wrong_run: s => { s.terminal.run_root += '-old'; s.prepare() },
  wrong_case: s => { s.terminal.case_id = 'natural_seven_after_ready'; s.prepare() },
  wrong_child: s => { s.terminal.child_pid++; s.prepare() },
  wrong_observer: s => { s.terminal.observer_pid++; s.prepare() },
  wrong_target_sha: s => { s.start.fixed_target_sha256 = '0'.repeat(64); s.terminal.fixed_target_sha256 = s.start.fixed_target_sha256; s.prepare() },
  wrong_target_path: s => { s.start.fixed_target_path += '-other'; s.terminal.fixed_target_path = s.start.fixed_target_path; s.prepare() },
  invalid_code_signal_pair: s => { s.terminal.actual_signal = 'SIGTERM'; s.prepare() },
  missing_exit: s => { s.terminal.exit_observed = false; s.prepare() },
  missing_close: s => { s.terminal.close_observed = false; s.prepare() },
  close_disagrees: s => { s.terminal.close_code = 7; s.prepare() },
  invalid_child: s => { s.start.child_pid = null; s.terminal.child_pid = null; s.prepare() },
  logs_without_terminal: s => {
    s.write('application-start.json', s.start)
    writeFileSync(join(s.root, 'events.ndjson'), '{"event":"exit_event","code":7}\n', { mode: 0o600 })
  }
}
for (const [name, prepare] of Object.entries(invalid)) {
  test(`EXIT-F/G: ${name} explicitly rejects success without inventing raw code`, () => {
    const s = sample()
    try {
      prepare(s)
      assert.deepEqual(s.run(), { status: 'failed' })
      assert.equal(s.result().application_outcome, 'Unknown')
      assert.equal(s.result().actual_code, null)
      assert.equal(s.result().reason, 'WITNESS_UNAVAILABLE_OR_INVALID')
    } finally { s.cleanup() }
  })
}

test('EXIT-F: result write failure explicitly returns failed', () => {
  const s = sample()
  try {
    s.prepare()
    mkdirSync(join(s.root, 'application-gate.json'))
    assert.deepEqual(s.run(), { status: 'failed' })
  } finally { s.cleanup() }
})

test('EXIT-G: TERM observation cannot conceal actual code7', () => {
  const s = sample()
  try {
    s.terminal.actual_code = 7
    s.terminal.close_code = 7
    s.prepare()
    assert.deepEqual(s.run(), { status: 'failed' })
    assert.equal(s.result().actual_code, 7)
    assert.equal(s.result().actual_signal, null)
    assert.equal(s.result().application_outcome, 'failure')
    assert.equal(s.result().reason, 'APPLICATION_NATURAL_NONZERO')
  } finally { s.cleanup() }
})

test('EXIT-B: natural zero with descendants remains full-group Unknown and fails', () => {
  const s = sample('natural_leader_descendant')
  try {
    s.terminal.termination_signal_observations = []
    s.prepare()
    assert.deepEqual(s.run(), { status: 'failed' })
    assert.equal(s.result().actual_code, 0)
    assert.equal(s.result().application_outcome, 'natural_zero')
    assert.equal(s.result().reason, 'FULL_GROUP_CLEANUP_UNKNOWN')
  } finally { s.cleanup() }
})

test('EXIT-F: spawn error with no child PID is failure, not a fabricated child exit', () => {
  const s = sample()
  try {
    s.start.child_pid = null
    Object.assign(s.terminal, { child_pid: null, spawn_error: { code: 'ENOENT', message: 'fixed synthetic spawn error' },
      exit_observed: false, actual_code: null, actual_signal: null, close_code: -2 })
    s.prepare()
    assert.deepEqual(s.run(), { status: 'failed' })
    assert.equal(s.result().application_outcome, 'failure')
    assert.equal(s.result().actual_code, null)
    assert.equal(s.result().exit_observed, false)
  } finally { s.cleanup() }
})
