import { join } from 'node:path'
import base from './playwright.config.mjs'
import { loadBinding } from './java-exit-reporter.mjs'

const runtime = loadBinding()
if (!base.webServer || Array.isArray(base.webServer)) throw new Error('JAVA_EXIT_SINGLE_OWNER_ONLY')
// 不增第二owner；标准webServer仍唯一负责等待、组TERM和超时KILL。
export default {
  ...base,
  testMatch: ['J-UNEXPECTED-TERM', 'J-SENSITIVITY'].includes(runtime.x.case_id)
    ? 'java-exit-boundary.spec.mjs' : 'private-startup.spec.mjs',
  reporter: [[runtime.reporterPath], ['list'], ['json', { outputFile: join(runtime.root, 'evidence/playwright-report.json') }]],
  webServer: { ...base.webServer, command: runtime.command }
}
