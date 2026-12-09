import assert from 'node:assert/strict'
import ts from 'typescript'
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const directory = path.dirname(fileURLToPath(import.meta.url))
const frontend = path.resolve(directory, '../../..')
const witness = path.join(directory, 'witness.ts')
const options = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Node10,
  noEmit: true,
  skipLibCheck: true,
  strictNullChecks: true,
  types: []
}
const sources = [
  'query-json-data',
  'query-select-rebuild',
  'query-single-select-carrier',
  'query-single-select-target-rebuild'
].map(name => path.join(frontend, 'src/custom-component/filter-copy', name + '.ts'))
const diagnose = files => ts.getPreEmitDiagnostics(ts.createProgram(files, options))
const positive = diagnose([witness, ...sources])
assert.deepEqual(
  positive.map(item => ts.flattenDiagnosticMessageText(item.messageText, '\n')),
  [],
  'POSITIVE_TYPE_WITNESS'
)
const negatives = [
  {
    id: 'S050-TYPE-ordinary-reason',
    source:
      "import type { OrdinarySelectRebuildFailureReason as R } from 'ENTRY/query-ordinary-select-rebuild'; const reason: R = 'UNKNOWN_REASON'",
    code: 2322
  },
  {
    id: 'S050-TYPE-single-reason',
    source:
      "import type { SingleSelectRebuildFailureReason as R } from 'ENTRY/query-single-select-rebuild'; const reason: R = 'UNKNOWN_REASON'",
    code: 2322
  },
  {
    id: 'S050-TYPE-default-reason',
    source:
      "import type { SingleSelectDefaultCopyFailureReason as R } from 'ENTRY/query-single-select-default-copy'; const reason: R = 'UNKNOWN_REASON'",
    code: 2322
  },
  {
    id: 'S050-TYPE-narrowing',
    source:
      "import { rebuildSingleSelectConfig as rebuild } from 'ENTRY/query-single-select-rebuild'; const result = rebuild({}); if(result.ok === true) result.reason",
    code: 2339
  },
  {
    id: 'S050-TYPE-required-input',
    source:
      "import { rebuildOrdinarySelectConfig as rebuild } from 'ENTRY/query-ordinary-select-rebuild'; rebuild()",
    code: 2554
  },
  {
    id: 'S050-TYPE-fixed-mode',
    source:
      "import { rebuildSelectConfig as rebuild } from 'ENTRY/query-select-rebuild'; rebuild({}, 'other')",
    code: 2345
  }
]
const temp = await mkdtemp(path.join(directory, '.types-'))
const results = []
try {
  for (const item of negatives) {
    const file = path.join(temp, 'negative.ts')
    const entry = path.join(frontend, 'src/custom-component/filter-copy').replaceAll('\\', '/')
    await writeFile(file, item.source.replaceAll('ENTRY', entry))
    const diagnostics = diagnose([file])
    assert.equal(diagnostics.length, 1, item.id + '_UNRELATED_DIAGNOSTICS')
    assert.equal(diagnostics[0].code, item.code, item.id + '_TARGET_DIAGNOSTIC')
    assert.equal(diagnostics[0].file.fileName, file)
    results.push({
      id: item.id,
      expected_diagnostic: item.code,
      observed_diagnostic: diagnostics[0].code,
      message: ts.flattenDiagnosticMessageText(diagnostics[0].messageText, '\n'),
      pass: true
    })
  }
} finally {
  await rm(temp, { recursive: true, force: true })
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
console.log(
  JSON.stringify({
    argv: process.argv,
    typescript: ts.version,
    positive: 'pass',
    negative: results,
    sources: await Promise.all(
      [witness, ...sources].map(async file => ({
        path: path.relative(frontend, file),
        sha256: sha(await readFile(file))
      }))
    ),
    cleanup: true
  })
)
