import argparse
import hashlib
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[5]
OLD = HERE.parent / 'design-output-r001'
PINNED = {
    'probe-r002.mjs': '0000000000000000000000000000000000000000000000000000000000000000',
    'controls-r001.mjs': '53c826f129c3059b68ca3d1ec1a481d3c0c8e0727fc7d4d120ec528049d026fd',
}


def demand(value, message):
    if not value:
        raise RuntimeError(message)


def sha(value):
    return hashlib.sha256(value).hexdigest()


parser = argparse.ArgumentParser(description='只在design-output-r002新建子目录，复跑同字节基线的root路径适配副本；禁止覆盖旧证据')
parser.add_argument('--output', required=True, help='design-output-r002之下尚不存在的直接子目录名称')
args = parser.parse_args()
demand(Path(args.output).name == args.output and args.output not in ('.', '..'), 'OUTPUT_MUST_BE_NEW_CHILD_NAME')
destination = HERE / args.output
destination.mkdir(exist_ok=False)
report = {'schema_version': 's051_safe_baseline_replay_v2', 'classification': 'baseline_replay_not_future_green', 'runs': []}
try:
    for filename, digest in PINNED.items():
        original = (OLD / filename).read_bytes()
        demand(sha(original) == digest, 'OLD_SOURCE_DIGEST_DRIFT:' + filename)
        source = original.decode()
        before = "const root = path.resolve(out, '../../../../../..')"
        demand(source.count(before) == 1, 'ROOT_PATH_ADAPTER_ANCHOR:' + filename)
        after = 'const root = ' + json.dumps(str(REPO))
        adapted = source.replace(before, after).encode()
        script = destination / filename
        script.write_bytes(adapted)
        argv = ['node', str(script)] + (['--mode=red'] if filename.startswith('probe-') else [])
        result = subprocess.run(argv, cwd=REPO, capture_output=True, text=True)
        record = {'source': str(OLD / filename), 'original_sha256': digest, 'adapter_sha256': sha(adapted), 'only_difference': {'before': before, 'after': after}, 'argv': argv, 'exit': result.returncode, 'stdout': result.stdout, 'stderr': result.stderr}
        report['runs'].append(record)
        if filename.startswith('probe-'):
            actual = json.loads((destination / 'probe-result-r002-red.json').read_text())
            c01 = next(row for row in actual['results'] if row['case_id'] == 'S051-C01')
            demand(result.returncode == 1 and actual['execution_ok'] is True, 'BASELINE_EXECUTION_OR_EXIT_FAILURE')
            demand(c01['actual_failure_fingerprint'] == 'FOLDED_DIAGNOSTIC_RECLONED_AND_SERIALIZED_WITHOUT_REVISION', 'RED_FINGERPRINT_MISMATCH_EXECUTION_FAILURE')
            demand(c01['counts'] == {'clipboard_read_clone': 8, 'observation_read_clone': 4, 'response_capture_clone': 0, 'diagnostic_serialize': 4}, 'BASELINE_COUNTER_SANITY_EXECUTION_FAILURE')
            demand(actual['fixture']['sha256'] == '847bcd795e30dec4785c08b0bfe1e964be1fca7b4c28b7c988d73710b2039685', 'C01_FIXTURE_DRIFT')
            demand(actual['cleanup']['temp_removed'] and not actual['cleanup']['cleanup_errors'], 'BASELINE_CLEANUP_FAILURE')
            record['contract_classification'] = 'original_valid_business_red'
            record['note'] = '固定源码基线sanity与指纹检查，不代替未来维护入口每类计数独立正控/断接控制'
        else:
            demand(result.returncode == 0, 'LOADER_CONTROLS_FAILURE')
    report['verdict'] = 'pass_safe_baseline_replay'
finally:
    (destination / 'safe-replay-result.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'output': str(destination), 'verdict': report['verdict'], 'old_evidence_untouched': True}, ensure_ascii=False))
