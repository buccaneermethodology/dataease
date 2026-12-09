import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

const actualPaths = new Set([
  'custom-component/filter-copy/mvp-filter-paste-cleanup.ts',
  'views/chart/components/js/G2TooltipCarousel.ts',
  'views/chart/components/js/panel/common/filter-paste-interaction.ts',
  'views/chart/components/js/panel/types/impl/g2-data-refresh.ts',
  'views/chart/components/js/tooltip-carousel-scroll.ts'
])

export function createActualLifecycleLoader(frontend, providers, globals = {}) {
  const cache = new Map()
  const sourceRoot = path.join(frontend, 'src')
  const load = (specifier, importer = path.join(sourceRoot, 'entry.ts')) => {
    const resolved = specifier.startsWith('@/')
      ? path.join(sourceRoot, specifier.slice(2))
      : specifier.startsWith('.')
      ? path.resolve(path.dirname(importer), specifier)
      : null
    const filename = resolved && (path.extname(resolved) ? resolved : resolved + '.ts')
    const relative = filename && path.relative(sourceRoot, filename)
    if (!actualPaths.has(relative)) {
      if (providers.has(specifier)) return providers.get(specifier)
      throw new Error(`UNDECLARED_LIFECYCLE_IMPORT: ${specifier} from ${importer}`)
    }
    if (cache.has(filename)) return cache.get(filename).exports
    const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
    }).outputText
    const module = { exports: {} }
    cache.set(filename, module)
    const context = {
      Error,
      console,
      queueMicrotask,
      ...globals,
      module,
      exports: module.exports,
      require: dependency => load(dependency, filename)
    }
    new vm.Script(code, { filename }).runInNewContext(context)
    return module.exports
  }
  return { load }
}

export function loadActualG2LabelGuard(frontend) {
  const filename = path.join(frontend, 'src/views/chart/components/js/panel/types/impl/g2.ts')
  const source = ts.createSourceFile(
    filename,
    fs.readFileSync(filename, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  )
  const names = ['LARGE_DATA_LABEL_MARK_KEY_PREFIX', 'isLargeDataLabelMark']
  const declarations = new Map()
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      const name = declaration.name.getText(source)
      if (names.includes(name)) declarations.set(name, declaration.getText(source))
    }
  }
  const actual = names
    .map(name => {
      if (!declarations.has(name)) throw new Error(`MISSING_ACTUAL_LABEL_GUARD: ${name}`)
      return `const ${declarations.get(name)};`
    })
    .join('\n')
  const code = ts.transpileModule(actual + '\nreturn {isLargeDataLabelMark}', {
    compilerOptions: { target: ts.ScriptTarget.ES2022 }
  }).outputText
  return new Function(code)()
}
