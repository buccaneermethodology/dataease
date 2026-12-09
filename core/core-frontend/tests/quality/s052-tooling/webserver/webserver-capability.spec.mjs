import { test, expect } from '@playwright/test'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = process.env.S052_RUN_ROOT
const caseId = process.env.S052_CASE_ID
const eventFile = join(root, 'events.ndjson')
const events = () => existsSync(eventFile)
  ? readFileSync(eventFile, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) : []

test.afterEach(async ({}, testInfo) => {
  if (existsSync(eventFile)) await testInfo.attach('owned-toy-events', {
    path: eventFile, contentType: 'application/x-ndjson'
  })
})

test(`S052-WEBSERVER-SPIKE/${caseId}`, async ({ request }, testInfo) => {
  const base = `http://127.0.0.1:${process.env.S052_PORT}`
  const response = await request.get(`${base}/health`)
  const identity = await response.json()
  await testInfo.attach('observed-http-identity', {
    body: JSON.stringify({ status: response.status(), identity }), contentType: 'application/json'
  })
  // URL readiness (including HTTP403) never replaces this fixed business identity check.
  expect(response.status()).toBe(200)
  expect(identity.kind).toBe('s052-owned-toy')
  expect(identity.case_id).toBe(caseId)

  if (caseId === 'lease_global_timeout') {
    await request.get(`${base}/block`, { timeout: 0 })
  } else if (caseId === 'parent_error_and_group_unknown') {
    throw new Error('S052 intentional parent test error; no full group membership proof')
  } else if (caseId === 'natural_seven_after_ready' || caseId === 'natural_leader_descendant') {
    if (caseId === 'natural_leader_descendant') {
      await expect.poll(() => events().some(row => row.mode === 'descendant' && row.event === 'started')).toBe(true)
    }
    try {
      await request.post(`${base}/exit`)
    } catch (error) {
      await testInfo.attach('exit-barrier-request-error', {
        body: String(error), contentType: 'text/plain'
      })
    }
    await expect.poll(() => events().some(row => row.event === 'exit_event' && row.mode !== 'descendant')).toBe(true)
    await testInfo.attach('exit-observation-boundary', {
      body: 'Toy exit event is recorded. Standard run success is not application success, raw OS exit7 or full group cleanup proof.',
      contentType: 'text/plain'
    })
  } else if (caseId === 'env_inheritance') {
    expect(identity.sentinel_present).toBe(true)
  }
})
