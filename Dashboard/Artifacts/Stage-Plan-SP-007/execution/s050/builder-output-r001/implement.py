import json,hashlib
from pathlib import Path
repo=Path.cwd();base=repo/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';manifest=json.loads((base/'builder-before-r001/manifest.json').read_text())
for item in manifest['files']:
 p=repo/item['path'];assert p.exists()==item['exists']
 if p.exists():
  assert hashlib.sha256(p.read_bytes()).hexdigest()==item['sha256'];assert p.read_bytes()==(repo/item['snapshot']).read_bytes()
p=repo/'core/core-frontend/src/custom-component/filter-copy'
(p/'query-json-data.ts').write_text('''// Callers validate the JSON domain before using these data-only operations.
export const cloneJson = <T>(value: T): T => {
  if (Array.isArray(value)) return value.map(item => cloneJson(item)) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, cloneJson(item)])
    ) as T
  }
  return value
}

export const sameJson = (left: unknown, right: unknown): boolean => {
  if (left === right) return true
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length &&
      left.every((item, index) => sameJson(item, right[index]))
  }
  const leftKeys = Object.keys(left)
  const rightKeys = Object.keys(right)
  return leftKeys.length === rightKeys.length && leftKeys.every(key =>
    Object.hasOwn(right, key) && sameJson(left[key], right[key])
  )
}
''')
s=(p/'query-ordinary-select-rebuild.ts').read_text();s="import { cloneJson, sameJson } from './query-json-data'\n\n"+s
s=s.replace('OrdinarySelectRebuild','SelectRebuild').replace('export const rebuildOrdinarySelectConfig = (input: unknown): SelectRebuildResult => {',"export type SelectRebuildMode = 'ordinary' | 'single' | 'default'\n\nexport const rebuildSelectConfig = (input: unknown, mode: SelectRebuildMode): SelectRebuildResult => {\n  const fixedFields = { ...FIXED_CONDITION_FIELDS, multiple: mode === 'ordinary', defaultValueCheck: mode === 'default' }\n  if (mode !== 'ordinary') delete fixedFields.defaultValue\n  if (mode === 'default') delete fixedFields.defaultMapValue")
a=s.index('const sameJson =');b=s.index('const isIsoUtc',a);s=s[:a]+s[b:]
a=s.index('const cloneJson =');b=s.index('export type SelectRebuildMode',a);s=s[:a]+s[b:]
s=s.replace('if (!isStringArray(value.selectValue) || !isStringArray(value.mapValue))',"if (mode === 'ordinary' && (!isStringArray(value.selectValue) || !isStringArray(value.mapValue)))")
s=s.replace("if (!hasExactKeys(condition, CONDITION_KEYS)) return fail('UNSUPPORTED_FIELD')", """const requiredKeys = mode === 'ordinary' ? CONDITION_KEYS : CONDITION_KEYS.filter(key =>
      key !== 'selectValue' && (mode === 'default' || key !== 'defaultValue')
    )
    const allowedKeys = mode === 'ordinary' ? CONDITION_KEYS : [...CONDITION_KEYS]
    if (!requiredKeys.every(key => Object.hasOwn(condition, key)) ||
      Object.keys(condition).some(key => !allowedKeys.includes(key))) return fail('UNSUPPORTED_FIELD')""")
s=s.replace("!isStringArray(condition.defaultValue) ||\n      condition.defaultValue.length !== 0 ||\n      !Array.isArray(condition.defaultMapValue) ||\n      condition.defaultMapValue.length !== 0 ||", """condition.checkedFields.length === 0 ||
      (mode === 'ordinary' && (!isStringArray(condition.defaultValue) || condition.defaultValue.length !== 0)) ||
      (mode === 'single' && Object.hasOwn(condition, 'defaultValue')) ||
      (mode === 'default' && typeof condition.defaultValue !== 'string') ||
      (mode !== 'ordinary' && Object.hasOwn(condition, 'selectValue') && typeof condition.selectValue !== 'string') ||
      !isStringArray(condition.mapValue) ||
      !isStringArray(condition.defaultMapValue) ||
      (mode !== 'default' && condition.defaultMapValue.length !== 0) ||""")
s=s.replace('Object.entries(FIXED_CONDITION_FIELDS).some(', 'Object.entries(fixedFields).some(')
s=s.replace('''    output.selectValue = []
    output.mapValue = []
    output.defaultValue = []
    output.defaultMapValue = []''','''    if (mode === 'ordinary') {
      output.selectValue = []
      output.mapValue = []
      output.defaultValue = []
      output.defaultMapValue = []
    } else if (mode === 'single') {
      delete output.selectValue
      delete output.defaultValue
      output.mapValue = []
    }''')
s=s.replace('''      return {
        id: node.nodeId,''','''      if (mode === 'default') {
        const output = cloneJson(original as JsonObject)
        output.id = node.nodeId
        output.datasetId = `${node.datasetId}--${node.conditionId}--${node.fieldId}`
        return output
      }
      return {
        id: node.nodeId,''')
(p/'query-select-rebuild.ts').write_text(s)
for filename,name,fn in [('query-ordinary-select-rebuild','OrdinarySelectRebuild','rebuildOrdinarySelectConfig'),('query-single-select-rebuild','SingleSelectRebuild','rebuildSingleSelectConfig'),('query-single-select-default-copy','SingleSelectDefaultCopy','copySingleSelectDefaultConfig')]:
 old=(p/(filename+'.ts')).read_text();head=old[:old.index('type AnyRecord')];head="import { rebuildSelectConfig } from './query-select-rebuild'\n\n"+head
 mode={'rebuildOrdinarySelectConfig':'ordinary','rebuildSingleSelectConfig':'single','copySingleSelectDefaultConfig':'default'}[fn]
 (p/(filename+'.ts')).write_text(head+f"export const {fn} = (input: unknown): {name}Result =>\n  rebuildSelectConfig(input, '{mode}')\n")
for filename in ['query-single-select-carrier','query-single-select-target-rebuild']:
 f=p/(filename+'.ts');s=f.read_text();a=s.index('const cloneJson =');b=s.index('\n}\n',a)+3;s=s[:a]+s[b:];f.write_text("import { cloneJson } from './query-json-data'\n"+s)
