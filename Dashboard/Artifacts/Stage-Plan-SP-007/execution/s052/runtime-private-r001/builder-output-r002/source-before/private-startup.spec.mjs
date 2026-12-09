import { test, expect } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { evidence } from './prepare-owned-config.mjs'

test('PRIVATE-COLD-START 新空私有环境request观察', async ({ request }) => {
  const observed = {
    startedAt: new Date().toISOString(),
    browserUsed: false, csvImported: false, businessSaveRequests: 0,
    umaskIs0077: process.umask() === 0o077,
    model: null, userInfo: null,
    claim: '社区desktop响应观察，不证明真实权限或独立任务身份'
  }
  try {
    const model = await request.get('/de2api/model')
    const modelBody = await model.json()
    const desktop = modelBody && typeof modelBody === 'object' && Object.hasOwn(modelBody, 'data')
      ? modelBody.data : modelBody
    observed.model = { httpStatus: model.status(), desktopIsTrue: desktop === true }
    expect(observed.model.httpStatus).toBe(200)
    expect(observed.model.desktopIsTrue).toBe(true)

    const user = await request.get('/de2api/user/info')
    const userBody = await user.json()
    const info = userBody && typeof userBody === 'object' && Object.hasOwn(userBody, 'data')
      ? userBody.data : userBody
    observed.userInfo = {
      httpStatus: user.status(),
      idPresent: typeof info?.id === 'string' && info.id.length > 0,
      oidPresent: typeof info?.oid === 'string' && info.oid.length > 0,
      matchesCurrentCommunityStub: info?.id === '1' && info?.oid === '1'
    }
    expect(observed.userInfo.httpStatus).toBe(200)
    expect(observed.userInfo.matchesCurrentCommunityStub).toBe(true)
    expect(observed.umaskIs0077).toBe(true)
  } finally {
    observed.finishedAt = new Date().toISOString()
    // 只白名单状态/布尔；不保存完整body、header、token或密码。
    writeFileSync(join(evidence, 'request-observations.json'),
      `${JSON.stringify(observed, null, 2)}\n`, { flag: 'wx', mode: 0o600 })
  }
})
