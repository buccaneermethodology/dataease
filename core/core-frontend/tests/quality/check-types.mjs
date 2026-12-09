import assert from 'node:assert/strict'
import ts from 'typescript'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const configFile = fileURLToPath(new URL('./tsconfig.json', import.meta.url))
const config = ts.readConfigFile(configFile, ts.sys.readFile)
if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'))
const parsed = ts.parseJsonConfigFileContent(
  config.config,
  ts.sys,
  fileURLToPath(new URL('.', import.meta.url))
)
assert.equal(parsed.errors.length, 0)
assert.equal(parsed.fileNames.length, 1)
const source = fileURLToPath(
  new URL(
    '../../src/custom-component/filter-copy/query-text-single-select-value-state.ts',
    import.meta.url
  )
)
const compile = mutation => {
  const host = ts.createCompilerHost(parsed.options)
  const read = host.readFile.bind(host)
  host.readFile = filename => {
    const text = read(filename)
    return filename === source && mutation ? text.replace(mutation, '') : text
  }
  const program = ts.createProgram(parsed.fileNames, parsed.options, host)
  assert.ok(program.getSourceFile(parsed.fileNames[0]), 'typecheck file actually compiled')
  return ts.getPreEmitDiagnostics(program)
}
const normal = compile()
if (normal.length) {
  console.error(
    ts.formatDiagnosticsWithColorAndContext(normal, {
      getCurrentDirectory: ts.sys.getCurrentDirectory,
      getCanonicalFileName: x => x,
      getNewLine: () => '\n'
    })
  )
  process.exitCode = 1
} else {
  const text = readFileSync(parsed.fileNames[0], 'utf8').split('\n')
  for (const [brand, marker] of [
    ['verifiedDesignValueSnapshotBrand', 'snapshot-brand'],
    ['verifiedDesignBindingBrand', 'binding-brand']
  ]) {
    const needle = `  readonly [${brand}]: true\n`
    assert.ok(readFileSync(source, 'utf8').includes(needle), `mutation anchor ${brand}`)
    const diagnostics = compile(needle)
    assert.equal(diagnostics.length, 1, `only target brand fails: ${brand}`)
    assert.equal(diagnostics[0].code, 2578, 'unused @ts-expect-error must detect weakened brand')
    const line = diagnostics[0].file.getLineAndCharacterOfPosition(diagnostics[0].start).line
    assert.ok(text[line].includes(marker), `target-specific mutation ${marker}`)
  }
  console.log(
    JSON.stringify({
      case_ids: [
        'S047-TYPE-VALID-POSITIVE',
        'S047-TYPE-OPAQUE-NEGATIVE',
        'S047-TYPE-BRAND-MUTATION'
      ],
      compiler: ts.version,
      compiled: parsed.fileNames,
      positive_and_negatives: true,
      single_brand_mutations_detected: 2
    })
  )
}
