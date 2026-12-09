import test from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import JavaExitReporter, { atomicPublish, diagnosticSnapshot, evaluateRecords, regularIdentity, runGate, runIdentity } from './java-exit-reporter.mjs'

// 仅合成记录；不import prepare、不spawn、不network、不signal，不准备应用root/DB。
const output = process.env.S052_RECORD_TEST_ROOT
assert.ok(output && resolve(output) === output && output.endsWith('/java-exit-runtime-r001/builder-output-r001'), '必须指定本Builder输出目录')
const clock = seq => ({ seq, monotonic_ns: String(seq * 1000), at: `2026-11-27T00:00:0${seq}.000Z` })
const line = message => `2026-11-27T00:00:00.000Z pw:webserver ${message}\n`
const command = 'exec fixed-observer-command'
const url = 'http://127.0.0.1:18357/de2api/model'
const prefix = Buffer.from(line(`HTTP GET: ${url}`) + line(`Starting WebServer process ${command}...`) + line('Process started') + line('WebServer available') + line('Terminating the WebServer'))
const final = Buffer.concat([prefix, Buffer.from(line('Terminated the WebServer'))])
const identity = { run_id: 'synthetic', case_id: 'J-NORMAL', root: '/synthetic/never-created', binding_sha256: 'a'.repeat(64), source_sha256: { observer: 'b'.repeat(64) }, tools: { java: { path: '/fixed/java', sha256: 'c'.repeat(64) }, jar: { path: '/fixed/jar', sha256: 'd'.repeat(64) } }, target_sha256: 'e'.repeat(64) }
const collector = { path: '/synthetic/diagnostic', dev: '9007199254740994', ino: '9007199254740995' }
function sample(pair = { code: 143, signal: null }) {
  return {
    identity: structuredClone(identity), init: { identity: structuredClone(identity), cli_pid: 101, collector: structuredClone(collector) },
    start: { identity: structuredClone(identity), cli_pid: 101, observer_pid: 102, observer_ppid: 101, child_pid: 103, spawn_observed: true, event: clock(1) },
    terminal: { identity: structuredClone(identity), cli_pid: 101, observer_pid: 102, observer_ppid: 101, child_pid: 103, spawn_error: null, exit_observed: true, close_observed: true, exit: { pair, event: clock(3) }, close: { pair: structuredClone(pair), event: clock(4) }, term: [{ event: clock(2), child_exit_seen: false, collector: structuredClone(collector), prefix: diagnosticSnapshot(prefix, command, url) }] },
    diagnostic: Buffer.from(final), collector: structuredClone(collector), command, url, shutdownObserved: true, originalStatus: 'passed'
  }
}
const cases = []
function rejects(name, mutate) {
  test(name, () => { const data = sample(); mutate(data); const result = evaluateRecords(data); assert.equal(result.accepted, false); assert.equal(result.status, 'failed'); cases.push({ name, accepted: false, reason: result.reason }) })
}
for (const pair of [{ code: 143, signal: null }, { code: null, signal: 'SIGTERM' }]) {
  test(`REC-ALLOW ${JSON.stringify(pair)}`, () => { assert.equal(evaluateRecords(sample(pair)).status, 'passed'); cases.push({ name: `REC-ALLOW ${JSON.stringify(pair)}`, accepted: true }) })
}
for (const [name, mutate] of [
  ['无intent', d => { d.terminal.term[0].prefix = diagnosticSnapshot(Buffer.from(line('Process started')), command, url) }],
  ['仅observer TERM', d => { d.terminal.term[0].prefix = null }],
  ['intent晚于exit', d => { d.terminal.term[0].child_exit_seen = true }],
  ['多TERM', d => { d.terminal.term.push(structuredClone(d.terminal.term[0])) }],
  ['多stop', d => { const b = Buffer.concat([prefix, Buffer.from(line('Terminating the WebServer'))]); d.terminal.term[0].prefix = diagnosticSnapshot(b, command, url); d.diagnostic = b }],
  ['多owner', d => { const b = Buffer.concat([Buffer.from(line('Starting WebServer process other...')), prefix]); d.terminal.term[0].prefix = diagnosticSnapshot(b, command, url); d.diagnostic = b }],
  ['prefix修改', d => { d.diagnostic[0] = 88 }],
  ['TERM序号晚', d => { d.terminal.term[0].event.seq = 5 }],
  ['单调时钟倒退', d => { d.terminal.exit.event.monotonic_ns = '1' }],
  ['壁钟倒退', d => { d.terminal.exit.event.at = '2020-01-01T00:00:00Z' }],
  ['shutdown缺失', d => { d.shutdownObserved = false }],
  ['final重复stop', d => { d.diagnostic = Buffer.concat([final, Buffer.from(line('Terminated the WebServer'))]) }]
]) rejects(`REC-INTENT ${name}`, mutate)
// 每种身份轴分别变异，不将一个不匹配替代整个family。
for (const record of ['init', 'start', 'terminal']) {
  for (const axis of ['run_id', 'case_id', 'root', 'binding_sha256', 'source_sha256', 'tools', 'target_sha256']) {
    rejects(`REC-IDENTITY ${record}.${axis}`, d => { d[record].identity[axis] = '错误身份' })
  }
  for (const tool of ['java', 'jar']) {
    for (const field of ['path', 'sha256']) rejects(`REC-IDENTITY ${record}.${tool}.${field}`, d => { d[record].identity.tools[tool][field] = '错误工具轴' })
  }
  rejects(`REC-IDENTITY ${record}.source.observer`, d => { d[record].identity.source_sha256.observer = '错误源码摘要' })
}
for (const [name, mutate] of [
  ['child PID', d => { d.terminal.child_pid = 104 }], ['observer PID', d => { d.terminal.observer_pid = 104 }],
  ['start PPID', d => { d.start.observer_ppid = 104 }], ['terminal PPID', d => { d.terminal.observer_ppid = 104 }],
  ['CLI PID', d => { d.terminal.cli_pid = 104 }], ['角色重叠', d => { d.start.child_pid = 101; d.terminal.child_pid = 101 }],
  ['diagnostic path', d => { d.terminal.term[0].collector.path = '/other' }],
  ['diagnostic inode', d => { d.terminal.term[0].collector.ino = '9007199254740996' }],
  ['diagnostic dev', d => { d.init.collector.dev = '2' }]
]) rejects(`REC-IDENTITY ${name}`, mutate)
for (const [name, mutate] of [
  ['缺start', d => { d.start = null }], ['缺terminal', d => { d.terminal = null }],
  ['无spawn', d => { d.start.spawn_observed = false }], ['缺exit', d => { delete d.terminal.exit }],
  ['exit未观察', d => { d.terminal.exit_observed = false }], ['缺close', d => { delete d.terminal.close }],
  ['close未观察', d => { d.terminal.close_observed = false }], ['exit-close不一致', d => { d.terminal.close.pair.code = 7 }],
  ['非法code-signal', d => { d.terminal.exit.pair.signal = 'SIGTERM'; d.terminal.close.pair.signal = 'SIGTERM' }],
  ['spawn error', d => { d.terminal.spawn_error = { code: 'ENOENT', event: clock(1) } }]
]) rejects(`REC-EVENTS ${name}`, mutate)
for (const pair of [{ code: 0, signal: null }, { code: 7, signal: null }, { code: null, signal: 'SIGKILL' }]) {
  rejects(`REC-REJECT ${JSON.stringify(pair)}`, d => { d.terminal.exit.pair = pair; d.terminal.close.pair = pair })
}
for (const status of ['failed', 'timedout', 'interrupted']) {
  test(`REC-STATUS-IO 原${status}`, () => { const d = sample(); d.originalStatus = status; assert.equal(evaluateRecords(d).status, status); cases.push({ name: `REC-STATUS-IO 原${status}`, status }) })
}
function withRecords(callback) {
  const root = mkdtempSync(join(output, 'synthetic-'))
  try {
    chmodSync(root, 0o700); mkdirSync(join(root, 'evidence'), { mode: 0o700 })
    const runtime = { root, digest: 'a'.repeat(64), x: { run_id: 'synthetic', case_id: 'J-NORMAL', source_sha256: {}, collector_path: join(root, 'evidence/playwright.stderr.txt'), stdout_path: join(root, 'evidence/playwright.stdout.txt') }, target: {}, command, binding: { webServer: { url } } }
    const d = sample(); d.identity = runIdentity(runtime)
    for (const key of ['init', 'start', 'terminal']) d[key].identity = structuredClone(d.identity)
    writeFileSync(runtime.x.collector_path, final, { flag: 'wx', mode: 0o600 })
    writeFileSync(runtime.x.stdout_path, '[WebServer] 2026-11-27 [ionShutdownHook] HikariPool-1 - Shutdown completed.\n', { flag: 'wx', mode: 0o600 })
    d.collector = regularIdentity(runtime.x.collector_path); d.init.collector = d.collector; d.terminal.term[0].collector = d.collector
    for (const [key, name] of [['init', 'java-run-init.json'], ['start', 'java-start.json'], ['terminal', 'java-terminal.json']]) atomicPublish(join(root, 'evidence', name), d[key])
    return callback(runtime, d)
  } finally { rmSync(root, { recursive: true, force: true }) }
}
test('REC-STATUS-IO 实际onEnd返回收紧status和原子不覆盖', () => {
  withRecords((runtime, d) => {
    assert.equal(JavaExitReporter.prototype.onEnd.call({ runtime, init: d.init }, { status: 'passed' }).status, 'passed')
    const gatePath = join(runtime.root, 'evidence/java-gate.json')
    const before = readFileSync(gatePath)
    assert.equal(JavaExitReporter.prototype.onEnd.call({ runtime, init: d.init }, { status: 'passed' }).status, 'failed')
    assert.deepEqual(readFileSync(gatePath), before)
    assert.equal(readdirSync(join(runtime.root, 'evidence')).some(n => n.endsWith('.tmp')), false)
  }); cases.push({ name: 'REC-STATUS-IO onEnd既有结果', status: 'failed' })
})
test('REC-STATUS-IO 原子publish异常与原非passed', () => {
  withRecords((runtime, d) => {
    for (const original of ['passed', 'failed', 'timedout', 'interrupted']) {
      const gate = runGate(runtime, d.init, original, () => { throw new Error('synthetic publication fault') })
      assert.equal(gate.status, original === 'passed' ? 'failed' : original)
    }
    assert.equal(existsSync(join(runtime.root, 'evidence/java-gate.json')), false)
  }); cases.push({ name: 'REC-STATUS-IO publish异常', status: 'failed' })
})
for (const variant of ['坏JSON', '缺record', 'record symlink', 'record mode', 'init改变']) {
  test(`REC-EVENTS 文件${variant}`, () => {
    withRecords((runtime, d) => {
      const path = join(runtime.root, 'evidence/java-start.json')
      if (variant === '坏JSON') writeFileSync(path, '{')
      if (variant === '缺record') rmSync(path)
      if (variant === 'record symlink') { rmSync(path); symlinkSync(join(runtime.root, 'evidence/java-terminal.json'), path) }
      if (variant === 'record mode') chmodSync(path, 0o644)
      if (variant === 'init改变') writeFileSync(join(runtime.root, 'evidence/java-run-init.json'), '{}')
      assert.equal(JavaExitReporter.prototype.onEnd.call({ runtime, init: d.init }, { status: 'passed' }).status, 'failed')
    }); cases.push({ name: `REC-EVENTS 文件${variant}`, status: 'failed' })
  })
}
test.after(() => {
  assert.equal(readdirSync(output).some(n => n.startsWith('synthetic-')), false, '合成临时目录必须finally清理')
  atomicPublish(join(output, 'synthetic-cases.json'), { synthetic_only: true, no_java_network_signal: true, cases })
})
