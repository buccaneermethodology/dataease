import json, subprocess, pathlib, hashlib
root = pathlib.Path.cwd()
out = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-output-r001/maintenance-targeted-r001'
out.mkdir(exist_ok=False)
selectors = [ ['--case', 'S049-HARNESS-RELIABILITY'], ['--case', 'S049-RUNNER-VERSION'], ['--case', 'S049-TYPE-STAGES'], ['--trace', 'S049-U02/s2-sdk/partial-internal-throw'], ['--trace', 'S049-NEGATIVE-CONTROLS/identity'], ['--trace', 'S049-REGRESSION-RESOURCE-HISTORY/C2-RD-THROW-01-unmount_then_handle_dispose/historical-opaque-destroy-entry'] ]
rows=[]
for i, selector in enumerate(selectors,1):
 child=subprocess.run(['node','tests/quality/s049-paste-reliability/check.mjs',*selector],cwd=root/'core/core-frontend',capture_output=True)
 (out/f'{i:02}.stdout').write_bytes(child.stdout)
 (out/f'{i:02}.stderr').write_bytes(child.stderr)
 try:
  d=json.loads(child.stdout)
  rows.append({'selector':selector,'exit':child.returncode,'run_id':d['run_id'],'source':d['test_source_fingerprint'],'source_drift':d['source_drift'],'execution_errors':d['execution_errors'],'overall':d['overall_verdict'],'results':[{'id':x['id'],'execution':x['execution_verdict'],'behavior':x['behavior_verdict'],'gaps':x.get('observation_gaps'),'violations':x.get('violations')} for x in d['results']]})
 except Exception as e: rows.append({'selector':selector,'exit':child.returncode,'error':str(e)})
 (out/'progress.json').write_text(json.dumps({'executed':i,'total':len(selectors)}))
(out/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'commands':len(rows),'execution_errors':sum(x.get('execution_errors',1) for x in rows)},ensure_ascii=False))
