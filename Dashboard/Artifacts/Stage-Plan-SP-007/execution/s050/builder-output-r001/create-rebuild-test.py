from pathlib import Path
base=Path('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050');out=Path('core/core-frontend/tests/quality/s050-query-rebuild');out.mkdir(parents=True,exist_ok=True)
prefix="""import { fileURLToPath } from 'node:url'
const testDir = path.dirname(fileURLToPath(import.meta.url))
const frontendRoot = path.resolve(testDir, '../../..')
const repoRoot = path.resolve(frontendRoot, '../..')
const frozenRoot = path.join(repoRoot, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050')
"""
for name in ['functions','compatibility','integration']:
 s=(base/f'design-output-r002/probe-{name}.mjs').read_text()
 # Add paths after imports before definitions.
 pos=s.index('const repo=') if 'const repo=' in s else s.index('const root =')
 s=s[:pos]+prefix+s[pos:]
 s=s.replace('const repo=process.cwd()','const repo=repoRoot').replace('const root = process.cwd()','const root = repoRoot')
 s=s.replace("const output=path.join(repo,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-output-r002')",'const output=frozenRoot')
 s=s.replace("const output = path.dirname(new URL(import.meta.url).pathname)",'const output = frozenRoot')
 s=s.replace("path.join(output,'../cases-r002.json')","path.join(output,'cases-r002.json')").replace("path.join(output, '../cases-r002.json')","path.join(output, 'cases-r002.json')")
 s=s.replace("path.join(output,'../design-output-r001/fixtures-r001.json')","path.join(output,'design-output-r001/fixtures-r001.json')").replace("path.join(output, '../design-output-r001/fixtures-r001.json')","path.join(output, 'design-output-r001/fixtures-r001.json')")
 s=s.replace("path.join(output, 'fixtures-compatibility-r002.json')","path.join(output, 'design-output-r002/fixtures-compatibility-r002.json')")
 # Reports returned on stdout; never write to frozen authority.
 import re
 s=re.sub(r"await writeFile\(path.join\(output,\s*'probe-[^']+'\),JSON.stringify\(report,null,2\)\+'\\n'\)","",s)
 s=re.sub(r"await writeFile\(path.join\(output,\s*'probe-[^']+'\), JSON.stringify\(report, null, 2\) \+ '\\n'\)","",s)
 s=s.replace("console.log(JSON.stringify({total:report.total,passed:report.passed,failed:report.failed,fingerprints:[...new Set(results.map(r=>r.fingerprint).filter(Boolean))]}))","console.log(JSON.stringify(report))")
 s=s.replace("console.log(JSON.stringify({total:report.total,passed:report.passed,failed:report.failed,fingerprints:results.map(r=>r.fingerprint).filter(Boolean)}))","console.log(JSON.stringify(report))")
 s=s.replace("console.log(JSON.stringify({ count: report.count, pass: report.pass, mutant_rejected_ids: killed }))","console.log(JSON.stringify(report))")
 if name=='compatibility':
  s=s.replace("const text = await readFile(source, 'utf8')", "const text = await readFile(source, 'utf8')")
  a=s.index("    const fieldStart =");b=s.index('\n  }\n}',a)
  block=s[a:b].replace('text.', 'coreText.').replace('text.slice','coreText.slice')
  block="    const corePath = path.join(frontend, 'src/custom-component/filter-copy/query-select-rebuild.ts')\n    const coreText = await readFile(corePath, 'utf8')\n"+block
  block=block.replace("mutants[module] = await load(source, entry, mutation)","const mutantCore = await load(corePath, 'rebuildSelectConfig', mutation)\n    mutants[module] = input => mutantCore(input, module)")
  s=s[:a]+block+s[b:]
 (out/f'{name}.mjs').write_text(s)
