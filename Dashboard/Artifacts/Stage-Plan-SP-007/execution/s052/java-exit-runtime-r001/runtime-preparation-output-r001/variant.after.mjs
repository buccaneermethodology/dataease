import { createHash, randomBytes } from 'node:crypto'
import { closeSync, existsSync, fstatSync, linkSync, lstatSync, openSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripVTControlCharacters } from 'node:util'

// 固定host/source候选；迁移host或工具必须重新审查并绑定，不提供任意命令入口。
export const REPO = '/Users/xiaomei/Documents/projects/dataease'
export const SOURCE = join(REPO, 'core/core-frontend/tests/quality/s052-tooling/private-runtime')
export const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const requireThat = (value, code) => { if (!value) throw new Error(code) }
const pid = value => Number.isSafeInteger(value) && value > 0
const matureSources = {
  'playwright/lib/runner/index.js': 'fc99c5a834c26d5c358b557ea3f224d2dbff982e07b20280b441538dcd5a0091',
  'playwright-core/lib/coreBundle.js': '874451b4e7acf90cda4330be42db2259c9e5036c22150f18016f04768434234c',
  'playwright/lib/cli/testActions.js': '40891b2478aac66e98ad18c7a5cfff874f23bd16473e93ed6a0c0d22a4c11475',
  'playwright/lib/common/index.js': '640dae1b3000215f9152c2f33c2d380eb67635e59aec63b4c0c99a9558fd5992',
  '.package-lock.json': '8ebf6007e606b1c2fdecdb46b19e4bf9d3e44052aed339ba81434722f1372fec'
}
const pinned = {
  bound_java: ['/opt/homebrew/Cellar/openjdk@21/21.0.12.1/libexec/openjdk.jdk/Contents/Home/bin/java', 'd7ab2ea6a7e731a8a2cee7d722046c9f7d8c5f184cd769b9954a392592337770'],
  bound_node: ['/Users/xiaomei/.nvm/versions/node/v24.21.0/bin/node', 'e4b5a3af0e05c75de2eae013904145f40fe7fc2a6e6f17510128bf45cca4e79b'],
  bound_playwright_cli: [join(SOURCE, '../node_modules/@playwright/test/cli.js'), '79e23e6a249176295b8490567daa7717448a75866d6ea6f6b296ff3d23305c69'],
  bound_jar_candidate: [join(REPO, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-source-file-r001/run-r001/source/core/core-backend/target/CoreApplication.jar'), '0bce5ec4ed0dbdd1ce2c9da3146543521625d3717829355ec1df45c0c0248003']
}
export function privateDirectory(path) {
  const stat = lstatSync(path)
  requireThat(stat.isDirectory() && !stat.isSymbolicLink() && realpathSync(path) === path && (stat.mode & 0o777) === 0o700, 'PRIVATE_DIRECTORY_REQUIRED')
}
export function regularIdentity(path, mode = 0o600) {
  const stat = lstatSync(path, { bigint: true })
  requireThat(stat.isFile() && !stat.isSymbolicLink() && (Number(stat.mode) & 0o777) === mode && realpathSync(path) === path, 'PRIVATE_REGULAR_FILE_REQUIRED')
  return { path, dev: String(stat.dev), ino: String(stat.ino) }
}
export function atomicPublish(path, value) {
  const temp = `${path}.${process.pid}.${randomBytes(8).toString('hex')}.tmp`
  let created = false
  try {
    const fd = openSync(temp, 'wx', 0o600)
    created = true
    try { writeFileSync(fd, `${JSON.stringify(value, null, 2)}\n`) } finally { closeSync(fd) }
    linkSync(temp, path) // 原子不覆盖；目标存在即失败。
  } finally { if (created) unlinkSync(temp) }
}
export function readRecord(path) {
  regularIdentity(path)
  return JSON.parse(readFileSync(path, 'utf8'))
}
export function expectedJava(binding) {
  const root = binding.bound_private_root
  const early = binding.java_exit.case_id === 'J-EARLY'
  return {
    path: pinned.bound_java[0],
    argv: [`-Duser.home=${root}/home`, '-jar', pinned.bound_jar_candidate[0], '--spring.profiles.active=desktop',
      `--spring.config.location=${early ? `file:${root}/config/required-missing.yml` : `classpath:/,file:${root}/config/application.yml`}`],
    cwd: `${root}/work`, env: { PATH: '/usr/bin:/bin', TMPDIR: `${root}/work/null` }
  }
}
export function observerCommand(binding, bindingPath, digest) {
  // 所有路径预先限制安全字符，成熟owner的shell只接收固定结构。
  return `exec /usr/bin/env -i PATH=/usr/bin:/bin TMPDIR=${binding.bound_private_root}/work/null S052_PRIVATE_BINDING_PATH=${bindingPath} S052_PRIVATE_BINDING_SHA256=${digest} ${pinned.bound_node[0]} ${SOURCE}/observe-bound-java.mjs`
}
export function loadBinding() {
  const path = process.env.S052_PRIVATE_BINDING_PATH
  const digest = process.env.S052_PRIVATE_BINDING_SHA256
  requireThat(typeof path === 'string' && resolve(path) === path && /^[a-zA-Z0-9_./@+-]+$/.test(path) && /^[a-f0-9]{64}$/.test(digest ?? ''), 'EXPLICIT_BINDING_REQUIRED')
  requireThat(lstatSync(path).isFile() && !lstatSync(path).isSymbolicLink(), 'BINDING_REGULAR_REQUIRED')
  const bytes = readFileSync(path)
  requireThat(sha(bytes) === digest, 'BINDING_DRIFT')
  const binding = JSON.parse(bytes)
  const x = binding.java_exit
  const root = binding.bound_private_root
  requireThat(binding.binding_input_policy?.path === path && x?.schema_version === 's052_java_exit_runtime_v1', 'JAVA_EXIT_BINDING_REQUIRED')
  requireThat(['J-NORMAL', 'J-EARLY', 'J-UNEXPECTED-TERM', 'J-SENSITIVITY'].includes(x.case_id) && /^[a-zA-Z0-9_-]+$/.test(x.run_id), 'FIXED_CASE_REQUIRED')
  requireThat(typeof root === 'string' && root.startsWith(`${REPO}/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/java-exit-runtime-r001/`) && /^[a-zA-Z0-9_./@+-]+$/.test(root) && resolve(root) === root, 'OWN_ROOT_REQUIRED')
  privateDirectory(root)
  privateDirectory(join(root, 'evidence'))
  for (const [key, [fixedPath, digest]] of Object.entries(pinned)) {
    const item = binding[key]
    const actual = resolve(REPO, item?.path ?? '')
    requireThat(actual === resolve(fixedPath) && item.sha256 === digest && lstatSync(actual).isFile() && !lstatSync(actual).isSymbolicLink() && sha(readFileSync(actual)) === digest, `PIN_DRIFT:${key}`)
  }
  const names = ['prepare-owned-config.mjs', 'playwright.config.mjs', 'private-startup.spec.mjs', 'observe-bound-java.mjs', 'java-exit-reporter.mjs', 'java-exit-reporter.test.mjs', 'playwright.java-exit.config.mjs', 'java-exit-boundary.spec.mjs']
  requireThat(eq(Object.keys(x.source_sha256).sort(), [...names].sort()), 'SOURCE_SET_REQUIRED')
  for (const name of names) requireThat(/^[a-f0-9]{64}$/.test(x.source_sha256[name]) && sha(readFileSync(join(SOURCE, name))) === x.source_sha256[name], `SOURCE_DRIFT:${name}`)
  for (const [name, digest] of Object.entries(matureSources)) requireThat(sha(readFileSync(join(SOURCE, '../node_modules', name))) === digest, `MATURE_SOURCE_DRIFT:${name}`)
  let reporterPath = join(SOURCE, 'java-exit-reporter.mjs')
  if (x.case_id === 'J-SENSITIVITY') {
    requireThat(x.reporter_variant?.path === join(root, 'java-exit-reporter.variant.mjs') && /^[a-f0-9]{64}$/.test(x.reporter_variant.sha256), 'EXACT_VARIANT_REQUIRED')
    reporterPath = x.reporter_variant.path
    regularIdentity(reporterPath)
    requireThat(sha(readFileSync(reporterPath)) === x.reporter_variant.sha256, 'VARIANT_DRIFT')
  } else requireThat(!x.reporter_variant, 'VARIANT_FORBIDDEN')
  requireThat(x.collector_path === join(root, 'evidence/playwright.stderr.txt') && x.stdout_path === join(root, 'evidence/playwright.stdout.txt'), 'COLLECTOR_PATH_REQUIRED')
  requireThat(process.execPath === pinned.bound_node[0] && binding.cwd === join(root, 'work'), 'RUNTIME_IDENTITY_REQUIRED')
  requireThat(!Array.isArray(binding.webServer) && binding.webServer?.reuseExistingServer === false && binding.webServer.cwd === binding.cwd && binding.webServer.url === `http://127.0.0.1:${binding.bound_port}/de2api/model` && eq(binding.webServer.gracefulShutdown, { signal: 'SIGTERM', timeout: 10000 }) && binding.webServer.stdout === 'pipe' && binding.webServer.stderr === 'pipe', 'SINGLE_STANDARD_OWNER_REQUIRED')
  requireThat(Number.isInteger(binding.bound_port) && binding.bound_port >= 18357 && binding.bound_port <= 18360, 'PORT_REQUIRED')
  const target = expectedJava(binding)
  requireThat(eq(x.java, target), 'FIXED_JAVA_ARGUMENTS_REQUIRED')
  if (x.case_id === 'J-EARLY') requireThat(!existsSync(join(root, 'config/required-missing.yml')), 'MISSING_CONFIG_MUST_BE_ABSENT')
  const command = observerCommand(binding, path, digest)
  const cliArgv = [pinned.bound_node[0], resolve(pinned.bound_playwright_cli[0]), 'test', '--config', join(SOURCE, 'playwright.java-exit.config.mjs'), '--workers=1', '--retries=0']
  return { binding, x, root, path, digest, target, reporterPath, command, cliArgv }
}
export function runIdentity(runtime) {
  return { run_id: runtime.x.run_id, case_id: runtime.x.case_id, root: runtime.root, binding_sha256: runtime.digest,
    source_sha256: runtime.x.source_sha256, reporter_variant: runtime.x.reporter_variant ?? null,
    mature_source_sha256: matureSources,
    tools: Object.fromEntries(Object.entries(pinned).map(([key, [path, sha256]]) => [key, { path: resolve(path), sha256 }])),
    target_sha256: sha(JSON.stringify(runtime.target)) }
}
function verifyCliEnvironment(runtime) {
  // host五键仍由宿主env-i精确提供；这是constructor时刻的派生环境，不能冒称host输入。
  const host = { PATH: '/usr/bin:/bin', TMPDIR: join(runtime.root, 'work/null'), DEBUG: 'pw:webserver', S052_PRIVATE_BINDING_PATH: runtime.path, S052_PRIVATE_BINDING_SHA256: runtime.digest }
  const derived = { PLAYWRIGHT_TEST: '1', BROWSERSLIST_IGNORE_OLD_DATA: 'true' }
  // 固定Node在本darwin/uid501的有限env子进程已观察到的平台值，不归因于Playwright。
  if (process.platform === 'darwin' && process.getuid() === 501) derived.__CF_USER_TEXT_ENCODING = '0x1F5:0x19:0x34'
  requireThat(Object.entries(host).every(([key, value]) => process.env[key] === value) && process.env.PLAYWRIGHT_TEST === '1' &&
    Object.keys(process.env).every(key => Object.hasOwn(host, key) || (Object.hasOwn(derived, key) && process.env[key] === derived[key])), 'EXACT_CLI_ENV_REQUIRED')
}
export function diagnosticSnapshot(bytes, command, url) {
  const lines = stripVTControlCharacters(bytes.toString('utf8')).split(/\r?\n/)
  const messages = lines.map(line => line.match(/^\d{4}-\d\d-\d\dT\S+Z pw:webserver (.*)$/)?.[1]).filter(Boolean)
  const launches = messages.filter(s => s.startsWith('Starting WebServer process '))
  const starts = messages.filter(s => s === 'Process started')
  const available = messages.filter(s => s === 'WebServer available')
  const stopping = messages.filter(s => s === 'Terminating the WebServer')
  const stopped = messages.filter(s => s === 'Terminated the WebServer')
  const valid = launches.length === 1 && launches[0] === `Starting WebServer process ${command}...` && starts.length === 1 && available.length === 1 && stopping.length === 1 && stopped.length === 0 && messages.includes(`HTTP GET: ${url}`) &&
    messages.indexOf(launches[0]) < messages.indexOf(starts[0]) && messages.indexOf(starts[0]) < messages.indexOf(available[0]) && messages.indexOf(available[0]) < messages.indexOf(stopping[0])
  return { valid, bytes: bytes.length, sha256: sha(bytes), matched: { launches, starts, available, stopping, stopped } }
}
export function evaluateRecords({ identity, init, start, terminal, diagnostic, collector, command, url, shutdownObserved, originalStatus }) {
  const fail = reason => ({ accepted: false, reason, original_status: originalStatus, status: originalStatus === 'passed' ? 'failed' : originalStatus })
  try {
    for (const record of [init, start, terminal]) requireThat(record && eq(record.identity, identity), 'IDENTITY_MISMATCH_OR_MISSING_RECORD')
    requireThat(pid(init.cli_pid) && pid(start.observer_pid) && pid(start.child_pid) && new Set([init.cli_pid, start.observer_pid, start.child_pid]).size === 3 && start.observer_ppid === init.cli_pid && start.cli_pid === init.cli_pid && terminal.cli_pid === init.cli_pid && terminal.observer_ppid === init.cli_pid && terminal.observer_pid === start.observer_pid && terminal.child_pid === start.child_pid, 'PROCESS_IDENTITY_MISMATCH')
    requireThat(eq(init.collector, collector), 'COLLECTOR_IDENTITY_MISMATCH')
    requireThat(start.spawn_observed === true && !terminal.spawn_error && terminal.exit_observed === true && terminal.close_observed === true, 'INCOMPLETE_OR_ERROR_EVENTS')
    requireThat(eq(terminal.exit.pair, terminal.close.pair), 'EXIT_CLOSE_MISMATCH')
    const pair = terminal.exit.pair
    requireThat((pair.code === 143 && pair.signal === null) || (pair.code === null && pair.signal === 'SIGTERM'), 'JAVA_PAIR_REJECTED')
    requireThat(terminal.term.length === 1, 'TERM_OBSERVATION_NOT_UNIQUE')
    const term = terminal.term[0]
    requireThat(term.child_exit_seen === false && eq(term.collector, collector) && term.prefix?.valid === true && term.prefix.bytes <= diagnostic.length && eq(diagnosticSnapshot(diagnostic.subarray(0, term.prefix.bytes), command, url), term.prefix), 'NO_VALID_PRIOR_FRAMEWORK_INTENT')
    const events = [start.event, term.event, terminal.exit.event, terminal.close.event]
    let seq = 0; let mono = -1n; let wall = -Infinity
    for (const event of events) {
      requireThat(typeof event.monotonic_ns === 'string' && /^\d+$/.test(event.monotonic_ns) && typeof event.at === 'string' && Number.isFinite(Date.parse(event.at)) && new Date(event.at).toISOString() === event.at, 'EVENT_CLOCK_FORMAT_INVALID')
      requireThat(Number.isSafeInteger(event.seq) && event.seq > seq && BigInt(event.monotonic_ns) > mono && Date.parse(event.at) >= wall, 'EVENT_ORDER_INVALID')
      seq = event.seq; mono = BigInt(event.monotonic_ns); wall = Date.parse(event.at)
    }
    const finalMessages = stripVTControlCharacters(diagnostic.toString('utf8')).split(/\r?\n/).map(s => s.match(/^\d{4}-\d\d-\d\dT\S+Z pw:webserver (.*)$/)?.[1]).filter(Boolean)
    requireThat(finalMessages.filter(s => s.startsWith('Starting WebServer process ')).length === 1 && finalMessages.filter(s => s === 'Terminating the WebServer').length === 1 && finalMessages.filter(s => s === 'Terminated the WebServer').length === 1 && finalMessages.indexOf('Terminated the WebServer') > finalMessages.indexOf('Terminating the WebServer'), 'FINAL_STANDARD_STOP_AMBIGUOUS')
    requireThat(shutdownObserved === true, 'SHUTDOWN_CORROBORATION_MISSING')
    requireThat(originalStatus === 'passed', 'ORIGINAL_STANDARD_STATUS_NOT_PASSED')
    return { accepted: true, reason: 'expected_java_stop_observed', original_status: originalStatus, status: 'passed' }
  } catch (error) { return fail(error.message) }
}
export function runGate(runtime, init, originalStatus, publish = atomicPublish) {
  let gate
  try {
    privateDirectory(runtime.root)
    privateDirectory(join(runtime.root, 'evidence'))
    const collector = regularIdentity(runtime.x.collector_path)
    regularIdentity(runtime.x.stdout_path)
    requireThat(eq(readRecord(join(runtime.root, 'evidence/java-run-init.json')), init), 'RUN_INIT_CHANGED')
    const stdout = stripVTControlCharacters(readFileSync(runtime.x.stdout_path, 'utf8'))
    gate = evaluateRecords({ identity: runIdentity(runtime), init,
      start: readRecord(join(runtime.root, 'evidence/java-start.json')),
      terminal: readRecord(join(runtime.root, 'evidence/java-terminal.json')),
      diagnostic: readFileSync(runtime.x.collector_path), collector, command: runtime.command, url: runtime.binding.webServer.url,
      shutdownObserved: /^.*\[WebServer\].*\[ionShutdownHook\].*HikariPool-1 - Shutdown completed\.$/m.test(stdout), originalStatus })
  } catch (error) { gate = { accepted: false, reason: error.message, original_status: originalStatus, status: originalStatus === 'passed' ? 'failed' : originalStatus } }
  gate.identity = runIdentity(runtime)
  gate.group_cleanup = 'Unknown'
  gate.os_signal_sender = 'Unknown'
  try { publish(join(runtime.root, 'evidence/java-gate.json'), gate) } catch (error) {
    gate = { ...gate, accepted: false, reason: `GATE_PUBLISH_FAILED:${error.code ?? error.message}`, status: originalStatus === 'passed' ? 'failed' : originalStatus }
    process.stderr.write(`S052_JAVA_GATE_PUBLISH_FAILED:${error.code ?? 'ERROR'}\n`)
  }
  return gate
}
export default class JavaExitReporter {
  constructor() {
    process.umask(0o077)
    this.runtime = loadBinding()
    const runtime = this.runtime
    requireThat(fileURLToPath(import.meta.url) === runtime.reporterPath && eq(process.argv, runtime.cliArgv) && process.cwd() === REPO, 'EXACT_STANDARD_CLI_REQUIRED')
    verifyCliEnvironment(runtime)
    const collector = regularIdentity(runtime.x.collector_path)
    const fd = fstatSync(2, { bigint: true })
    requireThat(fd.isFile() && (Number(fd.mode) & 0o777) === 0o600 && collector.dev === String(fd.dev) && collector.ino === String(fd.ino) && fd.size === 0n, 'CLI_FD2_PRIVATE_NEW_COLLECTOR_REQUIRED')
    const stdout = regularIdentity(runtime.x.stdout_path)
    const fd1 = fstatSync(1, { bigint: true })
    requireThat(fd1.isFile() && (Number(fd1.mode) & 0o777) === 0o600 && stdout.dev === String(fd1.dev) && stdout.ino === String(fd1.ino) && fd1.size === 0n, 'CLI_FD1_PRIVATE_NEW_STDOUT_REQUIRED')
    this.init = { identity: runIdentity(runtime), cli_pid: process.pid, collector, initialized_at: new Date().toISOString() }
    atomicPublish(join(runtime.root, 'evidence/java-run-init.json'), this.init)
  }
  onEnd(result) {
    const gate = runGate(this.runtime, this.init, result.status)
    return { status: result.status }
  }
}
