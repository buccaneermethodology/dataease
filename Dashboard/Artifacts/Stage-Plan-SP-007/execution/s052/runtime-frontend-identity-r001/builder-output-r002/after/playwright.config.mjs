import { defineConfig } from '@playwright/test'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadRuntime, verifyPrepared, verifyRuntimeEnvironment } from './prepare-owned-frontend.mjs'

process.umask(0o077)
const { contract, binding } = loadRuntime()
verifyRuntimeEnvironment(contract)
verifyPrepared(binding, contract)

// 当前只有标准Java webServer。Java薄见证另经独立交付/绑定/准入后再接，当前raw=Unknown。
export default defineConfig({
  testDir: dirname(fileURLToPath(import.meta.url)),
  testMatch: 'identity.spec.mjs',
  workers: 1,
  retries: 0,
  repeatEach: 1,
  fullyParallel: false,
  maxFailures: 1,
  forbidOnly: true,
  timeout: 120000,
  globalTimeout: 480000,
  reporter: [['list'], ['json', { outputFile: join(contract.paths.evidence, 'playwright-report.json') }]],
  outputDir: join(contract.paths.evidence, 'test-results'),
  use: { channel: 'chrome', headless: true, trace: 'off', screenshot: 'off', video: 'off' },
  webServer: { ...contract.standard_runner.webServer }
})
