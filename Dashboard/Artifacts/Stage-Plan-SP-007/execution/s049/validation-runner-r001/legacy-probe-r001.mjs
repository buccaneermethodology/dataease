import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const output = new URL('.', import.meta.url)
const source = JSON.parse(fs.readFileSync(new URL('source-audit-r001.json', output)))
const { validateInventory } = await import(pathToFileURL(source.frontend + '/tests/quality/run.mjs'))
const inventory = JSON.parse(fs.readFileSync(source.frontend + '/tests/quality/inventory-r001.json'))
const observations = []
for (const [label, mutate] of [
  ['schema', value => { value.extensions_r002[0].schema_version = 'unknown' }],
  ['hash', value => { value.extensions_r002[0].entries[0].entry_command.push('--unexpected') }],
  ['duplicate', value => { value.extensions_r002[0].entries.push(value.entries[0]) }]
]) {
  const changed = structuredClone(inventory)
  mutate(changed)
  const row = { label }
  for (const [mode, options] of [['legacy', undefined], ['latest', { version: 's049-v1' }]]) {
    try { row[mode] = { returned: validateInventory(changed, options).length } }
    catch (error) { row[mode] = { rejected: true, message: error.message } }
  }
  observations.push(row)
}
fs.writeFileSync(new URL('legacy-extension-negative-r001.json', output), JSON.stringify(observations, null, 2))
console.log(JSON.stringify(observations))
