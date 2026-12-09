import { defineConfig } from '@playwright/test'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import base from './playwright.config.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const quote = value => "'" + value.replace(/'/g, "'\\''") + "'"
const cases = new Set(['ready_and_expected_shutdown', 'natural_seven_before_ready',
  'natural_seven_after_ready', 'lease_global_timeout', 'TERM_then_KILL',
  'natural_leader_descendant', 'parent_error_and_group_unknown'])
if (!cases.has(process.env.S052_CASE_ID)) throw new Error('Only fixed application witness cases are supported')

// Original measurement config/spec/toy remain unchanged. No second test runner.
export default defineConfig({
  ...base,
  reporter: [[join(here, 'application-exit-reporter.mjs')], ['list'],
    ['json', { outputFile: join(process.env.S052_RUN_ROOT, 'playwright-report.json') }]],
  webServer: {
    ...base.webServer,
    command: `exec ${quote(process.execPath)} ${quote(join(here, 'observe-fixed-application.mjs'))}`
  }
})
