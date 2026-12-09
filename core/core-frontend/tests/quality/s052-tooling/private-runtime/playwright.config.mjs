import { defineConfig } from '@playwright/test'
import { join } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { binding, evidence, verifyBoundInputs, verifyPrepared } from './prepare-owned-config.mjs'

// 设置发生在真正的Playwright CLI进程，标准webServer创建的Java继承0077。
process.umask(0o077)
for (const key of ['PW_TEST_CONNECT_WS_ENDPOINT', 'PW_TEST_REUSE_CONTEXT', 'SELENIUM_REMOTE_URL']) {
  if (Object.hasOwn(process.env, key)) throw new Error(`S052_PRIVATE_REMOTE_CONTROL_PRESENT:${key}`)
}
verifyBoundInputs()
verifyPrepared()

export default defineConfig({
  testDir: dirname(fileURLToPath(import.meta.url)),
  testMatch: 'private-startup.spec.mjs',
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 60000,
  globalTimeout: 250000,
  reporter: [['list'], ['json', { outputFile: join(evidence, 'playwright-report.json') }]],
  outputDir: join(evidence, 'test-results'),
  use: {
    baseURL: `http://127.0.0.1:${binding.bound_port}`,
    trace: 'off',
    screenshot: 'off',
    video: 'off'
  },
  webServer: { ...binding.webServer }
})
