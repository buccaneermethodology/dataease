import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicPublish, diagnosticSnapshot, loadBinding, readRecord, regularIdentity, runIdentity } from './java-exit-reporter.mjs'

process.umask(0o077)
const runtime = loadBinding()
const identity = runIdentity(runtime)
const init = readRecord(join(runtime.root, 'evidence/java-run-init.json'))
if (JSON.stringify(init.identity) !== JSON.stringify(identity) || process.ppid !== init.cli_pid ||
  JSON.stringify(regularIdentity(runtime.x.collector_path)) !== JSON.stringify(init.collector)) {
  throw new Error('JAVA_OBSERVER_INIT_OR_PARENT_MISMATCH')
}
let sequence = 0
const event = () => ({ seq: ++sequence, monotonic_ns: String(process.hrtime.bigint()), at: new Date().toISOString() })
const terminal = {
  identity, cli_pid: init.cli_pid, observer_pid: process.pid, observer_ppid: process.ppid,
  child_pid: null, spawn_error: null, exit_observed: false, close_observed: false,
  exit: null, close: null, term: [], observer_result: null
}
let writeFailed = false
// 标准webServer的组信号直接到达Java；此处不forward、不计时、不重试。
process.on('SIGTERM', () => {
  const observation = { event: event(), child_exit_seen: terminal.exit_observed, collector: null, prefix: null }
  try {
    observation.collector = regularIdentity(runtime.x.collector_path)
    observation.prefix = diagnosticSnapshot(readFileSync(runtime.x.collector_path), runtime.command, runtime.binding.webServer.url)
  } catch (error) { observation.read_error = error.code ?? error.message }
  terminal.term.push(observation)
})
const child = spawn(runtime.target.path, runtime.target.argv, {
  cwd: runtime.target.cwd, env: runtime.target.env, shell: false, detached: false, stdio: 'inherit'
})
// 同步注册全部callback，不在spawn与事件注册之间await。
child.on('spawn', () => {
  const observed = event()
  terminal.child_pid = child.pid
  try {
    atomicPublish(join(runtime.root, 'evidence/java-start.json'), {
      identity, cli_pid: init.cli_pid, observer_pid: process.pid, observer_ppid: process.ppid,
      child_pid: child.pid, spawn_observed: true, event: observed
    })
  } catch (error) { writeFailed = true; process.stderr.write(`S052_JAVA_START_PUBLISH_FAILED:${error.code ?? 'ERROR'}\n`) }
})
child.on('error', error => {
  terminal.spawn_error = { event: event(), code: error.code ?? null, name: error.name }
})
child.on('exit', (code, signal) => {
  terminal.exit_observed = true
  terminal.exit = { pair: { code, signal }, event: event() }
})
child.on('close', (code, signal) => {
  terminal.close_observed = true
  terminal.close = { pair: { code, signal }, event: event() }
  terminal.observer_result = { planned_exit_code: writeFailed ? 1 : 0, java_pair_is_separate: true }
  try { atomicPublish(join(runtime.root, 'evidence/java-terminal.json'), terminal) } catch (error) {
    writeFailed = true
    process.stderr.write(`S052_JAVA_TERMINAL_PUBLISH_FAILED:${error.code ?? 'ERROR'}\n`)
  }
  process.exitCode = writeFailed ? 1 : 0
})
