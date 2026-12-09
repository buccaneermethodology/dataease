import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {createStoreHarness} from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/harness.mjs'
const harness = await createStoreHarness()
let report
try {
  const {api} = harness
  const token = api.beginMvpPasteObservation('target', 1)
  let notifications = 0
  const off = api.subscribeMvpFilterClipboard(() => notifications++)
  const before = api.getMvpPasteObservation('target')
  api.observeMvpPasteResponse(token, null)
  const after = api.getMvpPasteObservation('target')
  off()
  assert.equal(token !== null, true)
  assert.deepEqual(before, after)
  assert.equal(notifications, 1)
  report = {classification:'current_source_compatibility_witness', input:null, notifications, before, after}
} finally {
  const cleanup = await harness.cleanup()
  report = {...report, cleanup}
  await writeFile(new URL('./same-value-response.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
}
console.log(JSON.stringify({notifications:report.notifications,cleanup_errors:report.cleanup.cleanup_errors}))
