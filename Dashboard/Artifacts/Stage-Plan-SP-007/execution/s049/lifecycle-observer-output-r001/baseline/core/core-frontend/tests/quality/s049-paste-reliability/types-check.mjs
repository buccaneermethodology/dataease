import { readFile, access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createRequire } from 'node:module'
import { frontend, root, sha } from './registry.mjs'
const require = createRequire(import.meta.url)
const ts = require('typescript')
const { parse } = require('@babel/parser')
const directory = path.dirname(fileURLToPath(import.meta.url))
const target = path.join(
  frontend,
  'src/custom-component/filter-copy/mvp-filter-paste-coordinator.ts'
)
const cleanupTarget = path.join(
  frontend,
  'src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts'
)

function declarationProjection(source) {
  const ast = parse(source, { sourceType: 'module', plugins: ['typescript'] })
  const nodes = ast.program.body.filter(
    node =>
      (node.type === 'ImportDeclaration' && node.importKind === 'type') ||
      (node.type === 'ExportNamedDeclaration' &&
        ['TSTypeAliasDeclaration', 'TSInterfaceDeclaration'].includes(node.declaration?.type))
  )
  return {
    source: nodes.map(node => source.slice(node.start, node.end)).join('\n'),
    declarations: nodes.map(node => node.declaration?.id.name || node.source.value)
  }
}
function loosenPhase(source) {
  const ast = parse(source, { sourceType: 'module', plugins: ['typescript'] })
  const declared = ast.program.body.find(
    node =>
      node.type === 'ExportNamedDeclaration' &&
      node.declaration?.id?.name === 'PasteAdoptionOutcome'
  )?.declaration
  if (!declared || declared.type !== 'TSTypeAliasDeclaration')
    throw Error('OUTCOME_TYPE_DECLARATION_MISSING')
  const fields = []
  const visit = node => {
    if (!node || typeof node !== 'object') return
    if (
      node.type === 'TSPropertySignature' &&
      node.key.name === 'phase' &&
      node.typeAnnotation?.typeAnnotation?.type === 'TSLiteralType'
    ) {
      const literal = node.typeAnnotation.typeAnnotation
      if (literal.literal.type !== 'StringLiteral') throw Error('OUTCOME_PHASE_NOT_STRING_LITERAL')
      fields.push({ start: literal.start, end: literal.end, phase: literal.literal.value })
    }
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end', 'extra'].includes(key)) continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === 'object') visit(value)
    }
  }
  visit(declared.typeAnnotation)
  const phases = fields.map(field => field.phase).sort()
  if (
    JSON.stringify(phases) !==
    JSON.stringify(
      ['prepared', 'adopting', 'adopted', 'failed', 'restore_failed', 'retired'].sort()
    )
  )
    throw Error('OUTCOME_SIX_PHASE_CONTRACT_DRIFT:' + phases.join(','))
  let result = source
  for (const field of fields.sort((left, right) => right.start - left.start))
    result = result.slice(0, field.start) + 'string' + result.slice(field.end)
  return { source: result, phases }
}
function compile(filename, sources) {
  const config = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    types: [],
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts']
  }
  const host = ts.createCompilerHost(config)
  const read = host.readFile
  host.readFile = file => sources.get(path.resolve(file)) ?? read(file)
  const program = ts.createProgram([filename], config, host)
  return ts.getPreEmitDiagnostics(program).map(diagnostic => ({
    code: diagnostic.code,
    file: diagnostic.file ? path.relative(root, diagnostic.file.fileName) : null,
    start: diagnostic.start,
    message: ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
  }))
}
export async function runTypeTrace(trace) {
  const exists = await access(target).then(
    () => true,
    () => false
  )
  if (!exists)
    return {
      observations: { target: path.relative(root, target), target_exists: false },
      violations: [],
      structural_gap: true,
      injection: { planned: trace.parameters, hit_count: 0, sites: [] },
      cleanup: { files_written: 0, globals_modified: false },
      source_refs: []
    }
  const original = await readFile(target, 'utf8')
  const cleanup = await readFile(cleanupTarget, 'utf8')
  const coordinatorProjection = declarationProjection(original)
  const cleanupProjection = declarationProjection(cleanup)
  const sources = new Map([
    [target, coordinatorProjection.source],
    [cleanupTarget, cleanupProjection.source]
  ])
  const positiveFile = path.join(directory, 'stages.typecheck.ts')
  const negativeFile = path.join(directory, 'types.typecheck.ts')
  const positives = compile(positiveFile, sources)
  const negative = compile(negativeFile, sources)
  const relaxed = loosenPhase(coordinatorProjection.source)
  const loosened = compile(negativeFile, new Map([...sources, [target, relaxed.source]]))
  const actual = {
    valid_examples_compile: positives.length === 0,
    only_stage_negative_fails:
      negative.length === 1 &&
      [2322, 2353].includes(negative[0].code) &&
      negative[0].file === path.relative(root, negativeFile),
    removing_stage_constraint_is_detected: relaxed.phases.length === 6 && loosened.length === 0,
    unrelated_types_not_masking:
      positives.length === 0 &&
      negative.length === 1 &&
      negative[0].file === path.relative(root, negativeFile)
  }
  const observations = {
    target: path.relative(root, target),
    target_exists: true,
    target_type: 'PasteAdoptionOutcome',
    compiler: ts.version,
    classification: 'stage_type_contract',
    phases: relaxed.phases,
    positive_diagnostics: positives,
    negative_diagnostics: negative,
    relaxed_diagnostics: loosened,
    removed_constraint_count: relaxed.phases.length,
    projection: {
      kind: 'exact production type declarations and type-only imports; runtime bodies excluded',
      coordinator: coordinatorProjection.declarations,
      cleanup: cleanupProjection.declarations,
      all_projected_program_diagnostics_retained: true
    },
    predicates: actual,
    ...actual
  }
  const violations = Object.entries(trace.expected)
    .filter(([key, expected]) => actual[key] !== expected)
    .map(([predicate, expected]) => ({ predicate, expected, actual: actual[predicate] }))
  const source_refs = []
  for (const [file, bytes] of [
    [target, original],
    [cleanupTarget, cleanup],
    [positiveFile, await readFile(positiveFile)],
    [negativeFile, await readFile(negativeFile)]
  ])
    source_refs.push({ path: path.relative(root, file), sha256: sha(bytes) })
  return {
    observations,
    violations,
    injection: {
      planned: trace.parameters,
      hit_count: 6,
      sites: ['six actual phase discriminants, AST mutation in memory']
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
