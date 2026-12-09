from pathlib import Path
import subprocess, json, hashlib
root=Path.cwd()
out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-output-r002/targeted-r001'
out.mkdir(exist_ok=False)
selectors=[['--case','S049-POSITIVE-'+name] for name in ['G2','L7','L7PLOT','S2','INDICATOR','RICH-TEXT','PICTURE-GROUP-STATIC','PICTURE-GROUP-QUERIED']]
selectors += [['--case',name] for name in ['S049-POST-ADOPT-ERRORS','S049-CAPABILITY-QUERY-ADAPTER','S049-CAPABILITY-DEV-PERMISSION','S049-NEGATIVE-CONTROLS','S049-RESOURCE-WRAPPER','S049-U02']]
selectors += [['--trace','S049-REGRESSION-RESOURCE-HISTORY/'+name] for name in ['owner40','shape7','evolution9','c2-current50']]
selectors += [['--trace','S049-RESOURCE-G2-OWNED/slider-pointerdown-off/line-slider-drag/handle-then-unmount'],['--trace','S049-REGRESSION-S048/default']]
rows=[]
for index,selector in enumerate(selectors,1):
 argv=['node','tests/quality/s049-paste-reliability/check.mjs',*selector]
 child=subprocess.run(argv,cwd=root/'core/core-frontend',capture_output=True)
 (out/f'{index:02}.stdout').write_bytes(child.stdout)
 (out/f'{index:02}.stderr').write_bytes(child.stderr)
 try:
  d=json.loads(child.stdout)
  rows.append({'selector':selector,'exit':child.returncode,'run_id':d['run_id'],'source':d['test_source_fingerprint'],'source_drift':d['source_drift'],'execution_errors':d['execution_errors'],'overall':d['overall_verdict'],'policy_coverage':d['policy_coverage'],'results':[{'id':x['id'],'execution':x['execution_verdict'],'behavior':x['behavior_verdict'],'gaps':x.get('observation_gaps'),'predicates':x.get('predicate_results'),'violations':x.get('violations'),'error':x.get('error')} for x in d['results']]})
 except Exception as error:rows.append({'selector':selector,'exit':child.returncode,'parse_error':str(error)})
 (out/'progress.json').write_text(json.dumps({'executed':index,'total':len(selectors),'last':selector}))
(out/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'commands':len(rows),'execution_errors':sum(row.get('execution_errors',1) for row in rows)},ensure_ascii=False))
