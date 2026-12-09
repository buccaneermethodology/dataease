import json,hashlib
from pathlib import Path
q=Path('core/core-frontend/tests/quality');p=q/'inventory-r001.json';d=json.loads(p.read_text());d['extensions_r003']=[{'schema_version':'quality_extension_v1','id':'SP007-S050-r001','entries':[{'path':f'tests/quality/{name}/check.mjs','group':group,'entry_command':['node',f'tests/quality/{name}/check.mjs']} for name,group in [('s050-query-rebuild','unit'),('s050-query-observation','component'),('s050-query-types','types')]]}];p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');finger=hashlib.sha256(json.dumps(d['extensions_r003'],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
p=q/'run.mjs';s=p.read_text();s=s.replace("export function validateInventory",f"export const S050_EXTENSION_FINGERPRINT = '{finger}'\nexport function validateInventory");s=s.replace("['s048-v1', 's049-v1'].includes(version)","['s048-v1', 's049-v1', 's050-v1'].includes(version)");s=s.replace("  return version === 's048-v1' ? legacy : latest",'''  if (version === 's048-v1') return legacy
  if (version === 's049-v1') return latest
  assert.ok(Array.isArray(inventory.extensions_r003), 'S050_EXTENSION_MISSING')
  for (const extension of inventory.extensions_r003) {
    assert.equal(extension.schema_version, 'quality_extension_v1', 'S050_EXTENSION_SCHEMA')
    assert.equal(extension.id, 'SP007-S050-r001', 'S050_EXTENSION_ID')
    assert.ok(Array.isArray(extension.entries), 'S050_EXTENSION_ENTRIES')
  }
  const current = [...latest, ...inventory.extensions_r003.flatMap(extension => extension.entries)]
  const all = [...current, ...inventory.maintenance_entries]
  assert.equal(new Set(all.map(entry => entry.path)).size, all.length, 'DUPLICATE_PATH')
  assert.equal(
    createHash('sha256').update(JSON.stringify(inventory.extensions_r003)).digest('hex'),
    S050_EXTENSION_FINGERPRINT,
    'S050_EXTENSION_OMISSION_OR_ORDER_OR_COMMAND_DRIFT'
  )
  return current''');s=s.replace("const entries = validateInventory(inventory, { version: 's049-v1' })","const entries = validateInventory(inventory, { version: 's050-v1' })");s=s.replace("inventory_version: 's049-v1'","inventory_version: 's050-v1'");p.write_text(s)
p=q/'check-runner.mjs';s=p.read_text().replace('  S049_EXTENSION_FINGERPRINT,','  S049_EXTENSION_FINGERPRINT,\n  S050_EXTENSION_FINGERPRINT,');insert='''
function checkS050Version(inventory) {
  const previous = selectCurrentEntries(inventory, 's049-v1')
  const current = selectCurrentEntries(inventory, 's050-v1')
  assert.equal(previous.length, 54)
  assert.equal(current.length, 57)
  assert.deepEqual(current.slice(0, 54), previous, 'S050_OLD_54_IDENTITY')
  assert.deepEqual(current.slice(54).map(entry => entry.group), ['unit', 'component', 'types'])
  assert.equal(hash(JSON.stringify(inventory.extensions_r003)), S050_EXTENSION_FINGERPRINT)
  const controls = []
  for (const kind of ['omission', 'order', 'command', 'missing']) {
    const changed = structuredClone(inventory)
    if (kind === 'omission') changed.extensions_r003[0].entries.pop()
    if (kind === 'order') changed.extensions_r003[0].entries.reverse()
    if (kind === 'command') changed.extensions_r003[0].entries[0].entry_command.push('--injected')
    if (kind === 'missing') delete changed.extensions_r003
    assert.throws(() => validateInventory(changed, { version: 's050-v1' }), /S050_EXTENSION/)
    assert.deepEqual(selectCurrentEntries(changed, 's049-v1'), previous, 'OLDER_VERSION_DEPENDS_ON_S050')
    controls.push(kind)
  }
  for (const entry of current.slice(54)) {
    const actual = executeEntry({ ...entry, entry_command: ['node', '-e', 'process.exitCode=7'] })
    assert.equal(actual.exit, 7, 'S050_CHILD_FAILURE_NOT_FORWARDED')
  }
  return { current: 57, previous: 54, old_54_identity: true, negative_controls: controls, child_failures: 3 }
}
''';s=s.replace('export async function runRunnerChecks()',insert+'\nexport async function runRunnerChecks()');s=s.replace('  const importModes = checkImportModes()','  const importModes = checkImportModes()\n  const s050 = checkS050Version(inventory)');s=s.replace('    import_modes: importModes,','    s050,\n    import_modes: importModes,');p.write_text(s)
# All frozen byte inputs are explicit. Cases use canonical fixture IDs; files use raw bytes.
p=q/'replay-inputs-r001.json';d=json.loads(p.read_text());root=Path('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050');files=[str(root/name) for name in ['design-r002.md','cases-r002.json','source-trace-r002.json','design-output-r001/fixtures-r001.json','design-output-r002/fixtures-compatibility-r002.json']];spec=json.loads((root/'cases-r002.json').read_text());group={'schema_version':'quality_replay_s050_inputs_v1','files':[{'path':f,'serialization':'raw_bytes','sha256':hashlib.sha256(Path(f).read_bytes()).hexdigest()} for f in files],'case_ids':[row['id'] for key in ['cases','compatibility_cases','tool_cases','integration_cases','async_traces','controls'] for row in spec[key]]};d['s050_frozen_inputs_r001']=group;p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');group_sha=hashlib.sha256(json.dumps(group,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
p=q/'create-replay.py';s=p.read_text();at=s.index('\ndef main():');function='''
S050_INPUTS_SHA256 = 'GROUP_SHA'


def validate_s050_inputs(repo, inputs):
    group = inputs.get('s050_frozen_inputs_r001')
    if not isinstance(group, dict) or group.get('schema_version') != 'quality_replay_s050_inputs_v1':
        raise RuntimeError('S050_INPUT_SCHEMA')
    if canonical_sha(group) != S050_INPUTS_SHA256:
        raise RuntimeError('S050_INPUT_GROUP_DRIFT')
    for row in group['files']:
        relative = Path(row['path'])
        if relative.is_absolute() or '..' in relative.parts:
            raise RuntimeError('S050_INPUT_UNSAFE_PATH')
        source = repo / relative
        if source.is_symlink() or not source.is_file() or sha(source) != row['sha256']:
            raise RuntimeError('S050_INPUT_BYTE_DRIFT: ' + row['path'])
    spec_path = 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/cases-r002.json'
    spec = json.loads((repo / spec_path).read_text())
    ids = [row['id'] for key in ['cases', 'compatibility_cases', 'tool_cases',
                                'integration_cases', 'async_traces', 'controls'] for row in spec[key]]
    if ids != group['case_ids'] or len(ids) != 290 or len(set(ids)) != 290:
        raise RuntimeError('S050_CASE_IDENTITY_DRIFT')
    return {'paths': [row['path'] for row in group['files']],
            'group_sha256': canonical_sha(group), 'case_count': len(ids),
            'case_ids_match': True, 'raw_bytes_match': True}

'''.replace('GROUP_SHA',group_sha);s=s[:at]+function+s[at:];s=s.replace('    r005_validation = validate_r005_inputs(repo, inputs)','    s050_validation = validate_s050_inputs(repo, inputs)\n    selected.update(s050_validation[\'paths\'])\n    r005_validation = validate_r005_inputs(repo, inputs)');s=s.replace('    r005_replay_validation = validate_r005_inputs(output, inputs)','    r005_replay_validation = validate_r005_inputs(output, inputs)\n    s050_replay_validation = validate_s050_inputs(output, inputs)');s=s.replace("'r005_dependency_validation': {'source': r005_validation, 'candidate': r005_replay_validation},","'r005_dependency_validation': {'source': r005_validation, 'candidate': r005_replay_validation},\n              's050_dependency_validation': {'source': s050_validation, 'candidate': s050_replay_validation},");s=s.replace('enumerated actual fixtures + S048/S049 frozen inputs','enumerated actual fixtures + S048/S049/S050 frozen inputs');p.write_text(s)
p=q/'README.md';s=p.read_text()+'''

S050 新版本 `s050-v1` 在旧54项后追加三个入口，默认选择57项；`s048-v1`/`s049-v1`、原56源清单、52/53/54顺序与S049执行限额保留。`validateInventory` 的历史默认仍为 `s048-v1`，主runner显式选择 `s050-v1`。新增 `s050-query-types` 只参与新版本。runner自检覆盖追加组的遗漏、换序、命令篡改和三个入口的子失败传播。

在前端目录执行 `node tests/quality/s050-query-rebuild/check.mjs`、`node tests/quality/s050-query-observation/check.mjs`、`node tests/quality/s050-query-types/check.mjs`。第一入口覆盖冻结159函数、55兼容、7工具和4组合案，并重跑5个原fixture入口。第二入口直接消费60个冻结轨迹及5控制身份（含8次控制见证）：真实完整Select SFC隔离挂载，组件适配域、交集域及模型独立域分别判定，不能把组件事件适配等同模型全部identity。SDK/Store/UI/平台工具为显式mock，cascade-utils/componentUtils及新增内部helper按真实路径解析，未知import立即失败。每次挂载finally卸载、恢复descriptor、取消计时器并删除专属tmp。第三入口用TypeScript compiler API验证合法类型及只有目标契约非法的六个反例。stdout含argv、源码/fixture摘要、逐case结果及清理信息；不代表独立验收、浏览器视觉或服务器持久化。

重放输入新增独立 `s050_frozen_inputs_r001`，绑定r002 Design/cases/source-trace和两份fixture的原始字节及全部290稳定身份。create-replay在源树及空候选树分别复算，失败非零；不重写冻结expected，不从原工作区挂载fixture。原S049 r005物化、依赖前提及后端预备字节边界继续适用。新增正式入口可在空重放树使用相同argv执行。
''';p.write_text(s)
