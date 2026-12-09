import { readFile, access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createRequire } from 'node:module'
import { frontend, root, sha } from './registry.mjs'
const require = createRequire(import.meta.url),
  ts = require('typescript')
const directory = path.dirname(fileURLToPath(import.meta.url))
const target = path.join(
  frontend,
  'src/custom-component/filter-copy/mvp-filter-paste-coordinator.ts'
)
function compile(filename, replacement) {
  const config = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    types: []
  }
  const host = ts.createCompilerHost(config),
    read = host.readFile
  host.readFile = file => (file === target && replacement !== undefined ? replacement : read(file))
  const program = ts.createProgram([filename], config, host)
  return ts.getPreEmitDiagnostics(program).map(diagnostic => ({
    code: diagnostic.code,
    file: diagnostic.file ? path.relative(root, diagnostic.file.fileName) : null,
    message: ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
  }))
}
export async function runTypeTrace(trace) {
  const exists = await access(target).then(
    () => true,
    () => false
  )
  const positives = compile(path.join(directory, 'stages.typecheck.ts'))
  const negative = compile(path.join(directory, 'types.typecheck.ts'))
  const observations = {
    target: path.relative(root, target),
    target_exists: exists,
    target_type: 'PasteAdoptionOutcome',
    positive_diagnostics: positives,
    negative_diagnostics: negative,
    compiler: ts.version,
    classification: exists ? 'stage_type_contract' : 'type_structure_gap'
  }
  const source_refs = [
    {
      path: path.relative(root, path.join(directory, 'stages.typecheck.ts')),
      sha256: sha(await readFile(path.join(directory, 'stages.typecheck.ts')))
    },
    {
      path: path.relative(root, path.join(directory, 'types.typecheck.ts')),
      sha256: sha(await readFile(path.join(directory, 'types.typecheck.ts')))
    }
  ]
  if (!exists || positives.some(row => [2307, 2305].includes(row.code)))
    return {
      observations,
      violations: [],
      structural_gap: true,
      injection: { planned: trace.parameters, hit_count: 0, sites: [] },
      cleanup: { files_written: 0, globals_modified: false },
      source_refs
    }
  const original = await readFile(target, 'utf8')
  const relaxed = original.replace(
    /phase\s*:\s*(['"])(prepared|adopted|failed|restore_failed)\1/g,
    'phase: string'
  )
  const loosened = compile(path.join(directory, 'types.typecheck.ts'), relaxed)
  observations.relaxed_diagnostics = loosened
  observations.removed_constraint_count = (
    original.match(/phase\s*:\s*(['"])(prepared|adopted|failed|restore_failed)\1/g) || []
  ).length
  const actual = {
    valid_examples_compile: positives.length === 0,
    only_stage_negative_fails:
      negative.length > 0 && negative.every(row => [2322, 2353].includes(row.code)),
    removing_stage_constraint_is_detected: relaxed !== original && loosened.length === 0,
    unrelated_types_not_masking:
      positives.length === 0 && negative.every(row => [2322, 2353].includes(row.code))
  }
  observations.predicates = actual
  Object.assign(observations, actual)
  const violations = Object.entries(trace.expected)
    .filter(([key, expected]) => actual[key] !== expected)
    .map(([predicate, expected]) => ({ predicate, expected, actual: actual[predicate] }))
  source_refs.push({ path: path.relative(root, target), sha256: sha(original) })
  return {
    observations,
    violations,
    injection: {
      planned: trace.parameters,
      hit_count: relaxed !== original ? 1 : 0,
      sites: ['phase discriminant (memory only)']
    },
    cleanup: { files_written: 0, globals_modified: false },
    source_refs
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = await runTypeTrace({
    parameters: {},
    expected: {
      valid_examples_compile: true,
      only_stage_negative_fails: true,
      removing_stage_constraint_is_detected: true,
      unrelated_types_not_masking: true
    }
  })
  console.log(JSON.stringify(result, null, 2))
  process.exitCode = result.structural_gap ? 2 : result.violations.length ? 1 : 0
}
