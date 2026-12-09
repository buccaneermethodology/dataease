import { defineConfig } from '@playwright/test'
import { lstatSync, realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

for (const key of ['PW_TEST_CONNECT_WS_ENDPOINT', 'PW_TEST_REUSE_CONTEXT', 'SELENIUM_REMOTE_URL']) {
  if (Object.hasOwn(process.env, key)) {
    throw new Error(`S052_SMOKE_REMOTE_CONTROL_PRESENT: ${key}`)
  }
}

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../../../../../..')
const expectedRoot = join(repo,
  'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-browser-r001/run-r001')
const root = process.env.S052_SMOKE_ARTIFACT_ROOT
if (root !== expectedRoot) throw new Error('S052_SMOKE_EXACT_ARTIFACT_ROOT_REQUIRED')
const stat = lstatSync(root)
if (!stat.isDirectory() || stat.isSymbolicLink() || (stat.mode & 0o777) !== 0o700 ||
  realpathSync(root) !== expectedRoot) {
  throw new Error('S052_SMOKE_PRIVATE_ARTIFACT_DIRECTORY_REQUIRED')
}

// root 在首次标准CLI执行前创建；worker重复加载配置只校验，不重建或删除目录。
export default defineConfig({
  testDir: here,
  testMatch: 'runtime-smoke.spec.mjs',
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 20000,
  globalTimeout: 60000,
  reporter: [['list'], ['json', { outputFile: join(root, 'playwright-report.json') }]],
  outputDir: join(root, 'test-results'),
  use: {
    browserName: 'chromium',
    channel: 'chrome',
    headless: true,
    viewport: { width: 640, height: 360 },
    deviceScaleFactor: 1
  }
})
