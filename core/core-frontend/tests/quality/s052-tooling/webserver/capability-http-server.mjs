import http from 'node:http'
import { appendFileSync, lstatSync } from 'node:fs'
import { join } from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = process.env.S052_RUN_ROOT
if (!root || !lstatSync(root).isDirectory() || (lstatSync(root).mode & 0o777) !== 0o700) {
  throw new Error('A new private S052_RUN_ROOT is required')
}
const mode = process.argv[2]
const modes = new Set(['ready_and_expected_shutdown', 'natural_seven_before_ready',
  'natural_seven_after_ready', 'lease_global_timeout', 'TERM_then_KILL',
  'natural_leader_descendant', 'env_inheritance', 'ready403_wrong_identity',
  'parent_error_and_group_unknown', 'sentinel', 'descendant'])
if (!modes.has(mode)) throw new Error('Unknown fixed toy mode')

function event(name, detail = {}) {
  appendFileSync(join(root, 'events.ndjson'), JSON.stringify({
    event: name, pid: process.pid, ppid: process.ppid, mode, at_ms: Date.now(), ...detail
  }) + '\n')
}
let group = null
try {
  group = Number(execFileSync('/bin/ps', ['-p', String(process.pid), '-o', 'pgid='], {
    encoding: 'utf8', timeout: 500
  }).trim()) || null
} catch {
  // Missing group observation stays unknown; this does not prove cleanup.
}
event('started', { pgid: group })
process.on('exit', code => event('exit_event', { code }))
setTimeout(() => {
  event('self_limit')
  process.exit(0)
}, 4000)

if (mode === 'natural_seven_before_ready') {
  event('exit_intent', { code: 7, before_ready: true })
  process.exit(7)
}

if (mode === 'descendant') {
  setInterval(() => event('heartbeat'), 100)
} else {
  if (mode === 'natural_leader_descendant' || mode === 'parent_error_and_group_unknown') {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'descendant'], {
      // Do not keep the leader's stdout/stderr open through this child.
      // Otherwise leader-close cleanup is never exercised while the child lives.
      env: process.env, stdio: 'ignore'
    })
    event('descendant_spawned', { child_pid: child.pid })
  }
  const server = http.createServer((request, response) => {
    const path = new URL(request.url, 'http://127.0.0.1').pathname
    event('request', { path })
    if (path === '/exit') {
      const code = mode === 'natural_leader_descendant'
        ? Number(process.env.S052_LEADER_EXIT) : 7
      if (![0, 7].includes(code)) throw new Error('Unknown fixed leader exit')
      event('exit_barrier', { code })
      response.once('finish', () => setImmediate(() => process.exit(code)))
      response.end('exit barrier reached')
      return
    }
    if (path === '/block') {
      event('blocked_request')
      return
    }
    response.writeHead(mode === 'ready403_wrong_identity' ? 403 : 200, {
      'content-type': 'application/json; charset=utf-8'
    })
    response.end(JSON.stringify({
      kind: mode === 'ready403_wrong_identity' ? 'wrong-fixture' : 's052-owned-toy',
      case_id: process.env.S052_CASE_ID,
      sentinel_present: Object.hasOwn(process.env, 'S052_ENV_SENTINEL')
    }))
  })
  process.on('SIGTERM', () => {
    event('term_received')
    if (mode !== 'TERM_then_KILL') server.close(() => process.exit(0))
  })
  const port = Number(process.env.S052_PORT_TO_BIND || 0)
  server.listen(port, '127.0.0.1', () => {
    event('ready', { port: server.address().port })
    process.stdout.write(`S052_READY:${server.address().port}\n`)
  })
}
