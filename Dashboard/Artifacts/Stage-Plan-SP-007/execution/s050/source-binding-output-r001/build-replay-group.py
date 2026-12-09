import hashlib
import json
from pathlib import Path

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'source-binding-output-r001'
record = json.loads((out / 'prototype/s048-source-evolution-r001.json').read_text())
paths = {row['path'] for row in [record['parent_readback'], record['original_bytes'], record['before_manifest'], record['patch'], *record['authorization_refs']]}
paths.update(str((session / name).relative_to(root)) for name in ['source-binding-design-r001.md', 'source-binding-cases-r001.json', 'source-binding-source-trace-r001.json', 'source-binding-design-intake-r001.md', 'source-binding-output-r001/prototype/s048-source-evolution-r001.json'])
records = [{'path': name, 'serialization': 'raw_bytes', 'sha256': hashlib.sha256((root/name).read_bytes()).hexdigest()} for name in sorted(paths)]
record_sha = hashlib.sha256((out / 'prototype/s048-source-evolution-r001.json').read_bytes()).hexdigest()
records.append({'path': 'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-evolution-r001.json', 'serialization': 'raw_bytes', 'sha256': record_sha})
group = {'schema_version': 'quality_replay_s050_s048_source_binding_v1', 'files': records, 'source_path': record['source_path'], 'old_sha256': record['old_sha256'], 'new_sha256': record['new_sha256'], 'record_sha256': record_sha}
encoded = json.dumps(group, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
value = {'group_key': 's050_s048_source_binding_inputs_r001', 'group': group, 'group_digest': {'serialization': 'canonical_json', 'sha256': hashlib.sha256(encoded).hexdigest()}, 'existing_groups_preserved': ['s049_r005_inputs_r001', 's050_frozen_inputs_r001'], 'availability': {'existing_frozen_paths': len(paths), 'future_maintained_record': '由匹配Builder写入，精确字节已冻结于prototype记录', 'future_code_auto_copied': ['s048-source-binding.mjs', 'check-s048-source-binding.mjs'], 'source_and_replay_validation': '原树及复制后树调用实际解析器及回读其source_refs；仅Node内置库，无node_modules前置'}, 'scope': 'source身份维护输入可得性，原39/184/九负控和290/733按各原入口'}
(out / 'replay-additions.json').write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n')
print(json.dumps({'group_files': len(records), 'canonical_sha256': value['group_digest']['sha256'], 'future_record_sha256': record_sha}))
