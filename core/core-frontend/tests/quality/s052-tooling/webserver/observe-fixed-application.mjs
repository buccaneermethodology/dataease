import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, linkSync, lstatSync, openSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const target = fileURLToPath(new URL('./capability-http-server.mjs', import.meta.url))
const targetSha = '3975ddaab582a89186da921f109018563adb9db789d7702d464b66605b8defd8'
const cases = new Set(['ready_and_expected_shutdown', 'natural_seven_before_ready',
  'natural_seven_after_ready', 'lease_global_timeout', 'TERM_then_KILL',
  'natural_leader_descendant', 'parent_error_and_group_unknown'])
const caseId = process.env.S052_CASE_ID
const root = process.env.S052_RUN_ROOT
if (!root || !cases.has(caseId)) throw new Error('A private root and fixed application case are required')
const rootStat = lstatSync(root)
if (!rootStat.isDirectory() || rootStat.isSymbolicLink() || (rootStat.mode & 0o777) !== 0o700 || realpathSync(root) !== root) {
  throw new Error('S052_RUN_ROOT must be a new canonical 0700 directory')
}
if (createHash('sha256').update(readFileSync(target)).digest('hex') !== targetSha) {
  throw new Error('Fixed application SHA mismatch')
}
if (caseId === 'natural_leader_descendant' && !['0', '7'].includes(process.env.S052_LEADER_EXIT)) {
  throw new Error('The fixed leader exit must be 0 or 7')
}

// link is atomic and fails when the destination exists; rename alone would overwrite it.
function writeOnce(name, record) {
  const destination = join(root, name)
  const temporary = `${destination}.${process.pid}.tmp`
  const fd = openSync(temporary, 'wx', 0o600)
  try {
    writeFileSync(fd, JSON.stringify(record) + '\n')
  } finally {
    closeSync(fd)
  }
  try {
    linkSync(temporary, destination)
  } finally {
    unlinkSync(temporary)
  }
}

// Only this fixed toy is launched. The standard webServer owns the group and its timeouts.
const child = spawn(process.execPath, [target, caseId], {
  shell: false, detached: false, stdio: ['ignore', 'inherit', 'inherit'],
  env: Object.fromEntries(['PATH', 'LANG', 'TZ', 'TMPDIR', 'S052_RUN_ROOT', 'S052_CASE_ID',
    'S052_LEADER_EXIT', 'S052_PORT_TO_BIND'].filter(key => process.env[key] !== undefined)
    .map(key => [key, process.env[key]]))
})
const identity = {
  run_root: root, case_id: caseId, fixed_target_path: target, fixed_target_sha256: targetSha,
  observer_pid: process.pid, child_pid: child.pid ?? null
}
let spawnError = null
let exit = null
let finalized = false
const signals = []
child.once('error', error => {
  spawnError = { code: error.code ?? null, message: error.message }
})
child.once('exit', (code, signal) => {
  exit = { code, signal }
})
child.once('close', (code, signal) => {
  if (finalized) return
  finalized = true
  writeOnce('application-terminal.json', {
    schema_version: 's052_direct_child_terminal.v1', ...identity,
    spawn_error: spawnError, exit_observed: exit !== null,
    actual_code: exit?.code ?? null, actual_signal: exit?.signal ?? null,
    close_observed: true, close_code: code, close_signal: signal,
    termination_signal_observations: signals
  })
  // This is the observer's exit, never a replacement for the recorded child result.
  process.exitCode = spawnError ? 1 : (code ?? 1)
})
process.on('SIGTERM', () => {
  // Observation only: no sender claim, forwarding, timer, or process-group scan.
  signals.push('SIGTERM')
})
writeOnce('application-start.json', {
  schema_version: 's052_direct_child_start.v1', ...identity
})
