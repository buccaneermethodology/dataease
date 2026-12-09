import hashlib,json,shutil
from pathlib import Path
root=Path.cwd();base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';before=json.loads((base/'source-binding-before-r001/manifest.json').read_text());parent=json.loads((base/'unified-candidate-r002/manifest.json').read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for r in before['files']:
 p=root/r['path'];assert p.exists()==r['exists']
 if r['exists']:assert sha(p)==r['sha256'] and p.read_bytes()==(root/r['snapshot']).read_bytes()
for r in parent['files']:assert sha(root/r['path'])==r['sha256']
q=root/'core/core-frontend/tests/quality';s=q/'s049-paste-reliability'
shutil.copyfile(base/'source-binding-output-r001/prototype/s048-source-binding.mjs',s/'s048-source-binding.mjs')
shutil.copyfile(base/'source-binding-output-r001/prototype/s048-source-evolution-r001.json',s/'s048-source-evolution-r001.json')
shutil.copyfile(base/'source-binding-routing-output-r001/variant-sources/check-hooked.mjs',s/'check.mjs')
text=(base/'source-binding-routing-output-r001/variant-sources/controller-source.mjs').read_text()
text=text.replace("const temp = await realpath(await mkdtemp(path.join(tmpdir(), 's049-source-binding-controls-')))\n",'')
needle='let currentCase\n';assert text.count(needle)==1;text=text.replace(needle,"const rawTemp = await mkdtemp(path.join(tmpdir(), 's049-source-binding-controls-'))\nlet temp = rawTemp\n"+needle)
text=text.replace('try {\n  for (const ref of [record.parent_readback', 'try {\n  temp = await realpath(rawTemp)\n  for (const ref of [record.parent_readback')
text=text.replace('await rm(temp, { recursive: true, force: true })','await rm(rawTemp, { recursive: true, force: true })')
(s/'check-s048-source-binding.mjs').write_text(text)
addition=json.loads((base/'source-binding-output-r001/replay-additions.json').read_text());p=q/'replay-inputs-r001.json';inputs=json.loads(p.read_text());assert addition['group_key'] not in inputs;inputs[addition['group_key']]=addition['group'];p.write_text(json.dumps(inputs,ensure_ascii=False,indent=2)+'\n')
p=q/'create-replay.py';text=p.read_text();at=text.index('\ndef main():');function='''
S048_BINDING_GROUP_SHA256 = 'be47e58732e95d6eed351c485d78cb684e1c96a7653eca54e67d53ae4007faa0'


def validate_s048_source_binding_inputs(repo, inputs):
    group = inputs.get('s050_s048_source_binding_inputs_r001')
    if not isinstance(group, dict) or group.get('schema_version') != 'quality_replay_s050_s048_source_binding_v1':
        raise RuntimeError('S048_BINDING_INPUT_SCHEMA')
    if canonical_sha(group) != S048_BINDING_GROUP_SHA256:
        raise RuntimeError('S048_BINDING_INPUT_GROUP_DRIFT')
    files = group['files']
    paths = [row['path'] for row in files]
    if len(paths) != 13 or len(set(paths)) != 13:
        raise RuntimeError('S048_BINDING_INPUT_IDENTITY')
    for row in files:
        relative = Path(row['path'])
        if relative.is_absolute() or '..' in relative.parts:
            raise RuntimeError('S048_BINDING_INPUT_UNSAFE_PATH')
        source = repo / relative
        if row.get('serialization') != 'raw_bytes' or source.is_symlink() or not source.is_file():
            raise RuntimeError('S048_BINDING_INPUT_MISSING: ' + row['path'])
        if sha(source) != row['sha256']:
            raise RuntimeError('S048_BINDING_INPUT_BYTE_DRIFT: ' + row['path'])
    script = """
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const root = process.argv[1]
const sha = value => createHash('sha256').update(value).digest('hex')
const parent = JSON.parse(await readFile(path.join(root, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/s048-final-count-readback-r001.json')))
const original = { source: parent.source, readback: { path: 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/s048-final-count-readback-r001.json', sha256: 'c48d10c81c1734a87d5e0351c3ab40e48f4b8fa6f7337435fb6be424a8c6e59a' } }
const before = JSON.stringify(original)
const modulePath = path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs')
const { resolveS048SourceBinding } = await import(pathToFileURL(modulePath))
const binding = await resolveS048SourceBinding(root, original)
assert.equal(JSON.stringify(original), before, 'S048_BINDING_PARENT_MUTATION')
assert.equal(binding.source.path, 'core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs')
assert.equal(binding.source.sha256, 'e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc')
for (const ref of binding.source_refs) assert.equal(sha(await readFile(path.join(root, ref.path))), ref.sha256)
console.log(JSON.stringify({ binding, tested_helper: { path: path.relative(root, modulePath), sha256: sha(await readFile(modulePath)) }, parent_unchanged: true, actual_refs_match: true }))
"""
    child = subprocess.run(['node', '--input-type=module', '-e', script, str(repo)],
                           cwd=repo, capture_output=True, text=True)
    if child.returncode:
        raise RuntimeError('S048_BINDING_RESOLVER_EXECUTION: ' + child.stderr)
    resolved = json.loads(child.stdout)
    return {'paths': paths, 'group_sha256': canonical_sha(group), 'file_count': len(files),
            'raw_bytes_match': True, 'actual_resolver': resolved}

''';text=text[:at]+function+text[at:]
text=text.replace('    s050_validation = validate_s050_inputs(repo, inputs)',"    s048_binding_validation = validate_s048_source_binding_inputs(repo, inputs)\n    selected.update(s048_binding_validation['paths'])\n    s050_validation = validate_s050_inputs(repo, inputs)")
text=text.replace('    s050_replay_validation = validate_s050_inputs(output, inputs)','    s050_replay_validation = validate_s050_inputs(output, inputs)\n    s048_binding_replay_validation = validate_s048_source_binding_inputs(output, inputs)')
text=text.replace("'s050_dependency_validation': {'source': s050_validation, 'candidate': s050_replay_validation},","'s050_dependency_validation': {'source': s050_validation, 'candidate': s050_replay_validation},\n              's048_source_binding_validation': {'source': s048_binding_validation, 'candidate': s048_binding_replay_validation},")
p.write_text(text)
p=q/'README.md';p.write_text(p.read_text()+'''

## S050 S048精确源绑定及默认维护控制

当前默认仍为57入口；S049原733轨迹里的 `S049-REGRESSION-S048/default` 会先实际执行23个源绑定维护控制，成功后继续原S04839案、184子轨迹及九演进拒绝。单独定向执行 `node tests/quality/s049-paste-reliability/check.mjs --case S049-REGRESSION-S048 --trace S049-REGRESSION-S048/default`；手工控制入口为 `node tests/quality/s049-paste-reliability/check-s048-source-binding.mjs`。控制模块导入本身不执行；原inventory、CLI、案例ID、argv、限额和290/733/57分母不变。23控制及两路由集成见证另行计数。

实际维护解析器只识别唯一S048入口的原77f257…和获准e15344…两个raw字节版本。后一版本必须由固定演进record、原件、before manifest、patch和原授权出处核定，并从旧字节唯一插入helper行逐字节重建。record原始SHA固定，不允许通过重新格式化和改expected接受新字节。父registry/readback保持旧身份，observations分别记录parent_source和executed_source；source_refs只返回实际源码及其持久来源，临时变异目录不进入持久引用。

控制读取相邻实际维护helper字节作为UUT；3正例和20反例直接消费冻结source-binding-cases。合法new输入从旧原件及固定record重建。其默认执行结果放入observations.s048_source_binding_controls；失败为维护execution_error并沿原run可靠退出2，不当作业务RED。持久输入读取先于临时目录取得，mkdtemp之后的realpath和初始化都受finally保护；缺helper仍ENOENT且零目录残留。

重放独立组 `s050_s048_source_binding_inputs_r001` 固定13份原始字节和canonical组摘要。create-replay在源树及空候选树调用实际维护解析器、核实际source_refs与父对象不变；原r005及S050290组保留。源码读集包括新helper、固定record及控制入口。完整57/733、独立Validation及最终状态绑定仍须另外执行；上述定向证据不替代产品浏览器、持久化、权限或发布验证。
''')
print('seven maintenance paths prepared; before/22 parent candidate checked')
