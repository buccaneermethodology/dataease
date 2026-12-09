import { defineConfig } from '@playwright/test'
import { lstatSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:net'

const cases = new Set(['ready_and_expected_shutdown', 'natural_seven_before_ready',
  'natural_seven_after_ready', 'lease_global_timeout', 'TERM_then_KILL',
  'natural_leader_descendant', 'env_inheritance', 'ready403_wrong_identity',
  'existing_port', 'parent_error_and_group_unknown'])
const caseId = process.env.S052_CASE_ID
const root = process.env.S052_RUN_ROOT
if (!cases.has(caseId)) throw new Error('S052_CASE_ID must be one of the fixed ten cases')
if (!root || !lstatSync(root).isDirectory() || (lstatSync(root).mode & 0o777) !== 0o700) {
  throw new Error('A new private S052_RUN_ROOT is required')
}
const here = dirname(fileURLToPath(import.meta.url))
const quote = value => "'" + value.replace(/'/g, "'\\''") + "'"
let fixedPort
if (caseId === 'ready403_wrong_identity') {
  // Only this URL-readiness case needs a fixed port. A collision fails closed.
  fixedPort = Number(process.env.S052_FIXED_PORT || 0)
  if (!fixedPort) {
    const reservation = createServer()
    try {
      await new Promise((resolve, reject) => {
        reservation.once('error', reject)
        reservation.listen(0, '127.0.0.1', resolve)
      })
      fixedPort = reservation.address().port
      process.env.S052_FIXED_PORT = String(fixedPort)
    } finally {
      if (reservation.listening) await new Promise(resolve => reservation.close(resolve))
    }
  }
} else if (caseId === 'existing_port') {
  fixedPort = Number(process.env.S052_EXISTING_PORT)
  if (!Number.isInteger(fixedPort) || fixedPort < 1024 || fixedPort > 65535 ||
    [7070, 8100, 8110].includes(fixedPort)) throw new Error('Owned sentinel port required')
}
const usesUrl = fixedPort !== undefined
const webServer = {
  command: `exec ${quote(process.execPath)} ${quote(join(here, 'capability-http-server.mjs'))} ${quote(caseId)}`,
  cwd: here,
  env: { S052_PORT_TO_BIND: String(fixedPort || 0) },
  stdout: 'pipe', stderr: 'pipe', timeout: 1500, reuseExistingServer: false,
  gracefulShutdown: { signal: 'SIGTERM', timeout: 150 },
  ...(usesUrl ? { url: `http://127.0.0.1:${fixedPort}/health` } : {
    wait: { stdout: /S052_READY:(?<s052_port>\d+)/ }
  })
}
if (usesUrl) process.env.S052_PORT = String(fixedPort)

export default defineConfig({
  testDir: here,
  testMatch: 'webserver-capability.spec.mjs',
  workers: 1, retries: 0, forbidOnly: true,
  globalTimeout: caseId === 'lease_global_timeout' ? 500 : 3000,
  timeout: 1200,
  expect: { timeout: 700 },
  reporter: [['list'], ['json', { outputFile: join(root, 'playwright-report.json') }]],
  outputDir: join(root, 'test-results'),
  webServer
})
