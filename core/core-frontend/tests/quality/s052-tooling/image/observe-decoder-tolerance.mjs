import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'

// Observations of known decoder tolerance, not rejection assertions or test passes.
const inputs = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'))
const observations = inputs.observation_case_ids.map(caseId => {
  const { fixture } = inputs.fixture_entries.find(row => row.case_id === caseId)
  const bytes = Buffer.from(fixture.files['after.png'].content, 'base64')
  try {
    const image = PNG.sync.read(bytes, { checkCRC: true })
    return { case_id: caseId, outcome: 'accepted_by_decoder', width: image.width,
      height: image.height, rgba_bytes: image.data.length, rejection_proven: false }
  } catch (error) {
    return { case_id: caseId, outcome: 'rejected_by_decoder', message: error.message,
      rejection_proven: true }
  }
})
process.stdout.write(JSON.stringify({
  kind: 'decoder_tolerance_observations', observations,
  counted_as_guard_passes: false,
  claim_ceiling: 'Only the recorded inputs; no general PNG validity or product claim'
}, null, 2) + '\n')
