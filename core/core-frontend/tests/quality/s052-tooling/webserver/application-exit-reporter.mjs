import { createHash } from 'node:crypto'
import { closeSync, linkSync, lstatSync, openSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const target = fileURLToPath(new URL('./capability-http-server.mjs', import.meta.url))
const targetSha = '3975ddaab582a89186da921f109018563adb9db789d7702d464b66605b8defd8'
const cases = new Set(['ready_and_expected_shutdown', 'natural_seven_before_ready',
  'natural_seven_after_ready', 'lease_global_timeout', 'TERM_then_KILL',
  'natural_leader_descendant', 'parent_error_and_group_unknown'])
const groupCases = new Set(['natural_leader_descendant', 'parent_error_and_group_unknown'])
const validPid = value => Number.isSafeInteger(value) && value > 0
const validExit = (code, signal) => (Number.isInteger(code) && code >= 0 && code <= 255 && signal === null) ||
  (code === null && typeof signal === 'string' && /^SIG[A-Z0-9]+$/.test(signal))

function readPrivate(path) {
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.isSymbolicLink() || (stat.mode & 0o777) !== 0o600) {
    throw new Error('WITNESS_NOT_PRIVATE_REGULAR_FILE')
  }
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeResult(root, result) {
  const destination = join(root, 'application-gate.json')
  const temporary = `${destination}.${process.pid}.tmp`
  const fd = openSync(temporary, 'wx', 0o600)
  try {
    writeFileSync(fd, JSON.stringify(result, null, 2) + '\n')
  } finally {
    closeSync(fd)
  }
  try {
    linkSync(temporary, destination)
  } finally {
    unlinkSync(temporary)
  }
}

export default class ApplicationExitReporter {
  constructor(options = {}) {
    this.root = options.root ?? process.env.S052_RUN_ROOT
    this.caseId = options.caseId ?? process.env.S052_CASE_ID
  }

  printsToStdio() { return false }

  onEnd(result) {
    const outcome = {
      schema_version: 's052_application_gate.v1', run_root: this.root, case_id: this.caseId,
      standard_original_status: result.status, final_status: result.status,
      final_status_scope: 'This gate decision only; actual CLI exit is collected separately.',
      application_outcome: 'Unknown', reason: 'WITNESS_UNAVAILABLE',
      actual_code: null, actual_signal: null, exit_observed: false, close_observed: false,
      termination_signal_observations: [], TERM_sender_identity: 'not_independently_proven',
      cleanup_observation: 'Unknown', full_group_cleanup: 'Unknown'
    }
    let acceptable = false
    try {
      const stat = lstatSync(this.root)
      if (!stat.isDirectory() || stat.isSymbolicLink() || (stat.mode & 0o777) !== 0o700 ||
        realpathSync(this.root) !== this.root || !cases.has(this.caseId)) {
        throw new Error('RUN_IDENTITY_INVALID')
      }
      if (createHash('sha256').update(readFileSync(target)).digest('hex') !== targetSha) {
        throw new Error('FIXED_TARGET_SHA_MISMATCH')
      }
      const start = readPrivate(join(this.root, 'application-start.json'))
      const terminal = readPrivate(join(this.root, 'application-terminal.json'))
      if (start.schema_version !== 's052_direct_child_start.v1' || terminal.schema_version !== 's052_direct_child_terminal.v1') {
        throw new Error('WITNESS_SCHEMA_INVALID')
      }
      for (const record of [start, terminal]) {
        if (record.run_root !== this.root || record.case_id !== this.caseId ||
          record.fixed_target_path !== target || record.fixed_target_sha256 !== targetSha ||
          !validPid(record.observer_pid) || (record.child_pid !== null && !validPid(record.child_pid)) ||
          record.observer_pid === record.child_pid) throw new Error('WITNESS_IDENTITY_MISMATCH')
      }
      if (start.observer_pid !== terminal.observer_pid || start.child_pid !== terminal.child_pid) {
        throw new Error('WITNESS_CHILD_MISMATCH')
      }
      if (!Array.isArray(terminal.termination_signal_observations) ||
        terminal.termination_signal_observations.some(signal => signal !== 'SIGTERM')) {
        throw new Error('SIGNAL_OBSERVATION_INVALID')
      }
      if (terminal.spawn_error !== null) {
        if (typeof terminal.spawn_error !== 'object' || typeof terminal.spawn_error.message !== 'string') {
          throw new Error('SPAWN_ERROR_INVALID')
        }
        outcome.application_outcome = 'failure'
        outcome.reason = 'APPLICATION_SPAWN_ERROR'
      } else {
        if (!validPid(start.child_pid) || terminal.exit_observed !== true || terminal.close_observed !== true ||
          !validExit(terminal.actual_code, terminal.actual_signal) ||
          terminal.close_code !== terminal.actual_code || terminal.close_signal !== terminal.actual_signal) {
          throw new Error('ACTUAL_CHILD_RESULT_INVALID_OR_INCOMPLETE')
        }
        Object.assign(outcome, {
          actual_code: terminal.actual_code, actual_signal: terminal.actual_signal,
          exit_observed: true, close_observed: true,
          termination_signal_observations: terminal.termination_signal_observations,
          cleanup_observation: 'direct_child_closed_only'
        })
        if (terminal.actual_code !== null && terminal.actual_code !== 0) {
          outcome.application_outcome = 'failure'
          outcome.reason = 'APPLICATION_NATURAL_NONZERO'
        } else if (terminal.actual_signal !== null) {
          outcome.application_outcome = 'failure'
          outcome.reason = 'APPLICATION_SIGNAL_NOT_ACCEPTED'
        } else if (groupCases.has(this.caseId)) {
          outcome.application_outcome = 'natural_zero'
          outcome.reason = 'FULL_GROUP_CLEANUP_UNKNOWN'
        } else if (terminal.termination_signal_observations.includes('SIGTERM')) {
          outcome.application_outcome = 'expected_stop_observed'
          outcome.reason = 'DIRECT_CHILD_ZERO_AFTER_TERM_OBSERVATION'
          acceptable = true
        } else {
          outcome.application_outcome = 'natural_zero'
          outcome.reason = 'SERVICE_EXITED_WITHOUT_EXPECTED_STOP_OBSERVATION'
        }
      }
    } catch (error) {
      outcome.application_outcome = 'Unknown'
      outcome.reason = 'WITNESS_UNAVAILABLE_OR_INVALID'
      outcome.witness_error = String(error.message)
    }
    if (result.status === 'passed' && !acceptable) outcome.final_status = 'failed'
    try {
      writeResult(this.root, outcome)
    } catch (error) {
      // Do not rely on the runner's additional reporter-error safeguard.
      if (outcome.final_status === 'passed') outcome.final_status = 'failed'
      outcome.result_write_error = String(error.message)
    }
    process.stderr.write(`S052 application gate: ${JSON.stringify(outcome)}\n`)
    return { status: outcome.final_status }
  }
}
