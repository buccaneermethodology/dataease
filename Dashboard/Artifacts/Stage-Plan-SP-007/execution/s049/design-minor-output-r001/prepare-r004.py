import copy
import difflib
import hashlib
import json
from pathlib import Path

base = Path(__file__).resolve().parent.parent
output = Path(__file__).resolve().parent
original = json.loads((base / 'cases-r003.json').read_text())
updated = copy.deepcopy(original)
changes = [
    (66, 'S049-OWNER-UNMANAGED/after-W18', 'S049-OWNER-UNMANAGED/mark-noop'),
    (69, 'S049-OWNER-PREPARE-OFF/after-W18', 'S049-OWNER-PREPARE-OFF/snapshot-noop'),
]
for index, old, new in changes:
    assert updated['traces'][index]['argv'][5] == old
    assert updated['traces'][index]['id'] == new
    updated['traces'][index]['argv'][5] = new
module_path = base / 'design-repair-output-r002/materialize-r003.py'
namespace = {'__name__': 'materializer_library', '__file__': str(module_path)}
exec(compile(module_path.read_text(), str(module_path), 'exec'), namespace)
_, parent = namespace['read_package'](base / 'cases-r003.json')
materialized = namespace['materialize'](updated, parent)
updated['materialized_registry_sha256'] = namespace['canonical_sha'](materialized['traces'])
assert updated['materialized_fixtures_sha256'] == original['materialized_fixtures_sha256']
namespace['validate'](updated, parent, materialized)
(base / 'cases-r004.json').write_text(json.dumps(updated, ensure_ascii=False, indent=2) + '\n')

def differences(left, right, path=''):
    if type(left) is not type(right):
        return [path]
    if isinstance(left, dict):
        assert set(left) == set(right)
        return [item for key in left for item in differences(left[key], right[key], path + '/' + key)]
    if isinstance(left, list):
        assert len(left) == len(right)
        return [item for i, (a, b) in enumerate(zip(left, right))
                for item in differences(a, b, path + '/' + str(i))]
    return [] if left == right else [path]

actual_differences = differences(original, updated)
assert actual_differences == ['/traces/66/argv/5', '/traces/69/argv/5', '/materialized_registry_sha256']
copies = [
    (base / 'pre-review-output-r003/independent-audit-r003.py', output / 'independent-audit-r004.py',
     [("base / 'cases-r003.json'", "base / 'cases-r004.json'"),
      ("with_name('independent-audit-result-r003.json')", "with_name('independent-audit-result-r004.json')")]),
    (module_path, output / 'materialize-r004.py',
     [("parent.parent / 'cases-r003.json'", "parent.parent / 'cases-r004.json'")]),
]
copy_records = []
for source, destination, replacements in copies:
    before = source.read_text()
    after = before
    for old, new in replacements:
        assert after.count(old) == 1, old
        after = after.replace(old, new)
    restored = after
    for old, new in reversed(replacements):
        restored = restored.replace(new, old)
    assert restored == before, 'CHECK_LOGIC_CHANGED'
    destination.write_text(after)
    copy_records.append({'source': str(source.relative_to(base)), 'copy': str(destination.relative_to(base)),
        'source_sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
        'copy_sha256': hashlib.sha256(destination.read_bytes()).hexdigest(),
        'only_path_replacements': replacements, 'reverse_replacement_bytes_equal': True})
    (output / (destination.stem + '.path-only.diff')).write_text(''.join(difflib.unified_diff(
        before.splitlines(True), after.splitlines(True), fromfile=source.name, tofile=destination.name)))
report = {'changed_json_pointers': actual_differences,
    'corrections': [{'pointer': f'/traces/{index}/argv/5', 'before': old, 'after': new} for index, old, new in changes],
    'old_materialized_registry_sha256': original['materialized_registry_sha256'],
    'new_materialized_registry_sha256': updated['materialized_registry_sha256'],
    'materialized_fixtures_sha256_unchanged': updated['materialized_fixtures_sha256'],
    'fixture_oracle_steps_cases_policies_unchanged': True, 'copies': copy_records}
(output / 'exact-delta-r001.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(report, ensure_ascii=False))
