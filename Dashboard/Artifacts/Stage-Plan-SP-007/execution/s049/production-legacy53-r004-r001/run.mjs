import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const output = path.dirname(fileURLToPath(import.meta.url))
const plan = JSON.parse(await readFile(path.join(output, 'input.json'), 'utf8'))
const frontend = path.join(plan.tree, 'core/core-frontend')
const { validateInventory, executeEntry } = await import(
  pathToFileURL(path.join(frontend, 'tests/quality/run.mjs')).href
)
const inventory = JSON.parse(
  await readFile(path.join(frontend, 'tests/quality/inventory-r001.json'), 'utf8')
)
const oldEntries = validateInventory(inventory, { version: 's048-v1' })
const currentEntries = validateInventory(inventory, { version: 's049-v1' })
const executable = entry => ['unit', 'component', 'types'].includes(entry.group)
const select = entries => [
  ...entries.slice(0, 56).filter(executable),
  ...inventory.maintenance_entries,
  ...entries.slice(56).filter(executable)
]
const selected = select(oldEntries)
assert.equal(selected.length, 53)
assert.deepEqual(selected, select(currentEntries).slice(0, 53))
await writeFile(
  path.join(output, 'selected.json'),
  JSON.stringify(selected, null, 2) + '\n'
)
const results = []
for (const [index, entry] of selected.entries()) {
  const began = performance.now()
  const { stdout, stderr, ...result } = executeEntry(entry, frontend)
  const stem = String(index + 1).padStart(2, '0')
  await writeFile(path.join(output, stem + '.stdout'), stdout)
  await writeFile(path.join(output, stem + '.stderr'), stderr)
  results.push({ ...result, elapsed_ms: performance.now() - began })
  console.log(JSON.stringify({ index: index + 1, path: entry.path, exit: result.exit, error: result.error }))
}
await writeFile(
  path.join(output, 'entry-results.json'),
  JSON.stringify({ selected: selected.length, results }, null, 2) + '\n'
)
if (results.some(result => result.exit !== 0 || result.error || result.signal)) process.exitCode = 1
