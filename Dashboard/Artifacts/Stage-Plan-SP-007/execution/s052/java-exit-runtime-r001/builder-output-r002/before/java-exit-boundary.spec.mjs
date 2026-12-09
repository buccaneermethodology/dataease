import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { atomicPublish, loadBinding, readRecord, runIdentity } from './java-exit-reporter.mjs'

test('JAVA-EXIT-BOUNDARY 受控外部TERM前的ready屏障', async ({ request }) => {
  const runtime = loadBinding()
  expect(['J-UNEXPECTED-TERM', 'J-SENSITIVITY']).toContain(runtime.x.case_id)
  const response = await request.get('/de2api/model')
  expect(response.status()).toBe(200)
  const body = await response.json()
  expect(body && typeof body === 'object' && Object.hasOwn(body, 'data') ? body.data : body).toBe(true)
  const init = readRecord(join(runtime.root, 'evidence/java-run-init.json'))
  const start = readRecord(join(runtime.root, 'evidence/java-start.json'))
  expect(start.identity).toEqual(runIdentity(runtime))
  expect(start.cli_pid).toBe(init.cli_pid)
  expect(existsSync(join(runtime.root, 'evidence/java-terminal.json'))).toBe(false)
  atomicPublish(join(runtime.root, 'evidence/ready-barrier.json'), {
    identity: runIdentity(runtime), child_pid: start.child_pid, observer_pid: start.observer_pid,
    cli_pid: init.cli_pid, ready_at: new Date().toISOString(), operator: '另卡授权宿主单次TERM；spec不发信号'
  })
  await expect.poll(() => existsSync(join(runtime.root, 'evidence/java-terminal.json')), {
    timeout: 30000, message: '等待另卡授权宿主的受控TERM终态见证'
  }).toBe(true)
  // 这里只确认终态到达；最终协议与CLI收紧由onEnd Gate独立处理。
  expect(readRecord(join(runtime.root, 'evidence/java-terminal.json')).identity).toEqual(runIdentity(runtime))
})
