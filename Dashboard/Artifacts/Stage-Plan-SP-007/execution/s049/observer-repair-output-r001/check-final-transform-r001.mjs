import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
const require = createRequire(path.resolve('package.json'))
const { parse: parseAst } = require('@babel/parser')
const { parse: parseSfc } = require('@vue/compiler-sfc')
const { createInstrumentation } = await import(pathToFileURL(path.resolve('tests/quality/s049-paste-reliability/wrapper-traces.mjs')))
const sha = value => createHash('sha256').update(value).digest('hex')
const transform = createInstrumentation().transform
const paths = ['src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts', 'src/views/chart/components/views/index.vue', 'src/views/chart/components/views/components/FilterPasteRenderer.vue']
const rows = paths.map(file => {
  const raw = fs.readFileSync(file, 'utf8')
  const output = transform(file, raw)
  const script = file.endsWith('.vue') ? parseSfc(output).descriptor.scriptSetup.content : output
  parseAst(script, { sourceType: 'module', plugins: ['typescript'] })
  return { path: 'core/core-frontend/' + file, source_sha256: sha(raw), transformed_sha256: sha(output), parsed: true }
})
process.stdout.write(JSON.stringify({ rows, claim_ceiling: '三生产模块的观察插桩后语法自检，未运行生产应用' }, null, 2) + '\n')
