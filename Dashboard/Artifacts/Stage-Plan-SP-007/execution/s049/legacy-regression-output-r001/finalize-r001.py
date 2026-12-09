from pathlib import Path
import json,hashlib,tarfile,subprocess,datetime,difflib
root=Path('/Users/xiaomei/Documents/projects/dataease');out=Path(__file__).resolve().parent;base=out.parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat();write=lambda n,o:(out/n).write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n')
baseline=json.loads((out/'baseline-bindings.json').read_text());inputs=json.loads((out/'final-r001/input.json').read_text());results=json.loads((out/'final-r001/results.json').read_text());derived=json.loads((out/'derived-r001/results.json').read_text());paths=[x['path']for x in baseline['sources'][:6]]+[str(p.relative_to(root))for p in sorted((root/'core/core-frontend/tests/quality/s049-legacy-regression').glob('*.mjs'))]
assert len(paths)==8
for r in inputs['tests']:assert sha(root/r['path'])==r['sha256']
with tarfile.open(out/'test-baseline-r001.tar.gz')as t:before={m.name:t.extractfile(m).read()for m in t.getmembers()if m.isfile()}
changed=[p for p in paths if before.get(p,b'')!=(root/p).read_bytes()]
diff=''.join(''.join(difflib.unified_diff(before.get(p,b'').decode().splitlines(keepends=True),(root/p).read_text().splitlines(keepends=True),fromfile='a/'+p,tofile='b/'+p))for p in changed)
(out/'legacy-regression-adapter-r001.diff').write_text(diff)
(out/'legacy-regression-tests-r001.tar.gz').write_bytes((out/'final-r001/test-snapshot.tar.gz').read_bytes())
commands=[]
for index,p in enumerate(paths,1):
 args=['node','--check',p];r=subprocess.run(args,cwd=root,capture_output=True,text=True);assert r.returncode==0;commands.append({'argv':args,'exit_code':r.returncode})
args=['git','diff','--check','--']+paths;r=subprocess.run(args,cwd=root,capture_output=True,text=True);assert r.returncode==0;commands.append({'argv':args,'exit_code':r.returncode});write('local-checks-r001.json',{'checked_at':now(),'commands':commands})
rows=[]
for index,run in enumerate(results['rows'],1):
 raw=(out/'final-r001'/f'{index:02}.stdout.log').read_text();summary={}
 if index==3:
  summary=json.loads(next(line for line in raw.splitlines()if line.startswith('{"passed":')))
 else:
  try:parsed=json.loads(raw)
  except:parsed=json.loads(raw.strip().splitlines()[-1])
  summary={k:parsed[k]for k in ['passed','failed','execution','pass','semantic_failures','execution_errors','component_cases_executed','assertion_failures','supplemental_r013_passed','supplemental_r013_assertion_failures']if k in parsed}
 rows.append({**run,'summary':summary})
assert [r['exit_code']for r in rows]==[0,1,0,0,0,0] and derived['rows'][0]['exit_code']==0
map_report=json.loads((out/'final-r001/02.stdout.log').read_text());failures=[r for r in map_report['records']if r.get('verdict')=='SEMANTIC_FAIL'];assert len(failures)==14
write('maps-retired-metadata-counterexamples-r001.json',{'production':baseline['production_archive'],'test_snapshot_sha256':sha(out/'legacy-regression-tests-r001.tar.gz'),'original_assertions_unchanged':True,'records':failures,'source_cause':'G2 dispose捕获后detach mapPasteReady，metadata getter仅assertMapPreparation，已detach字段使alive/unmount门控失去检查','next':'root已确认真实生产兼容回归，原14断言保持，待另行单文件生产准入修复'})
old=json.loads((base/'production-legacy53-r004-r001/entry-results.json').read_text());by_path={r['path'].removeprefix('core/core-frontend/'):r for r in rows+derived['rows']}
write('legacy53-entry-mapping-r001.json',{'original_denominator':53,'original_order_argv_preserved':True,'current_lane_reexecuted':7,'rows':[{'ordinal':i+1,'path':r['path'],'original_argv':r['argv'],'r004_baseline_exit':r['exit'],'current':by_path.get(r['path'],{'state':'not_reexecuted_in_this_lane'})}for i,r in enumerate(old['results'])]})
proposal=json.loads((out/'legacy-policy-proposal-r002.json').read_text());by_id={r['id']:r for r in proposal['entries']};assert len(by_id)==8
h=by_id['HV001-003']['proposed_current'];assert len(h['registrations'])==8 and len(h['nested_returns_in_completion_order'])==7 and len(h['all_raw_notifications'])==5
for case in ['HV001-002','HV001-008','HV001-010']:
 p=by_id[case]['proposed_current'];assert p['closed_late_nested_returns']==[] and p['late_notifications']==[]
assert by_id['HV001-010']['proposed_current']['result_cleanup_errors']==['inner']
assert sha(out/'legacy-policy-proposal-r001.json')=='31b7d8eed3a3e58f30d3296ab36546643f0f0f8d6d59de8e67fb4b608cc0dc12'
write('policy-proposal-structure-check-r002.json',{'checked_at':now(),'status':'pass','candidate_sha256':sha(out/'legacy-policy-proposal-r002.json'),'case_count':8,'HV003_registrations':8,'HV003_nested_returns':7,'HV003_notifications':5,'original_r001_preserved':True,'claim':'仅结构/指定字段自验，待root固定后独立Delta核查'})
archive={'path':str((out/'legacy-regression-tests-r001.tar.gz').relative_to(root)),'sha256':sha(out/'legacy-regression-tests-r001.tar.gz'),'file_count':len(inputs['tests']),'owned_files':8,'read_only_dependencies':2}
write('candidate-files.json',{'schema_version':'s049_legacy_regression_candidate_v1','captured_at':now(),'write_paths':paths,'changed_paths':len(changed),'files':[{'path':p,'before_sha256':hashlib.sha256(before[p]).hexdigest()if p in before else None,'after_sha256':sha(root/p),'new':p not in before}for p in paths],'production':baseline['production_archive'],'test_archive':archive,'test_snapshot_files':inputs['tests'],'minimal_diff':{'path':'legacy-regression-adapter-r001.diff','sha256':sha(out/'legacy-regression-adapter-r001.diff'),'lines':len(diff.splitlines())},'policy_proposal_r001_sha256':sha(out/'legacy-policy-proposal-r001.json'),'policy_proposal_r002_sha256':sha(out/'legacy-policy-proposal-r002.json'),'pure_helper_and_reentrant_read_only':True})
write('results.json',{'schema_version':'s049_legacy_regression_results_v1','captured_at':now(),'status':'adapter_candidate_partial_original_failures_preserved','status_cn':'六入口接线候选，五通过、maps保留14条真实生产兼容失败，待root另行生产修复与最终验证','production':baseline['production_archive'],'test_archive':archive,'entries':rows,'entry_passed':5,'entry_failed':1,'execution_errors':0,'timeouts':0,'stdout_limit_exceeded':0,'maps':{'passed':303,'failed':14,'execution':0},'derived_harness_contract':derived['rows'][0],'assertion_preservation':'assertion-preservation-r001.json','policy_proposal':'legacy-policy-proposal-r002.json','original_scope':{'entries':53,'helper':23,'reentrant':10,'component':18,'CR':24,'QAC':11,'sessions':7,'closed_CR':10,'closed_QAC':['QAC-02'],'no_new_closure':True},'source_drift':[],'tmp_removed':True,'limits':['固定r006源码与具名Store/SDK/DOM/调度端口，实际SFC脚本层，真实浏览器/完整SDK/生产运行仍待后续','component本入口输出6个主case与8个supplemental，不替代原18组件case总分母的完整声明','原两个helper/reentrant未修改，r002 oracle候选待root冻结及独立Delta','当前maps14条原assert保持fail，root已安排后续单生产文件修复','本lane没有重复完整53/54或733运行']})
write('finding-dispositions.json',{'schema_version':'s049_legacy_regression_dispositions_v1','items':[{'id':'MAPS-ACTUAL-CLEANUP-IMPORTS','state':'adapter_landed_dot_pass_maps_semantic_counterexamples_preserved','evidence':['final-r001/results.json']},{'id':'RENDERER-ACTUAL-IMPORTS','state':'candidate_all_original_31_pass_no_timeout','evidence':['final-r001/04.stdout.log']},{'id':'PASTE-OWNER-JOURNAL','state':'candidate_original_21_pass_actual_methods_owner_snapshot','evidence':['final-r001/03.stdout.log','derived-r001/results.json']},{'id':'TOOLTIP-CLEANUP','state':'candidate_original_10_pass','evidence':['final-r001/05.stdout.log']},{'id':'G2-COMPONENT-DEPENDENCIES-OBSERVATION','state':'candidate_6_primary_8_supplemental_pass','evidence':['final-r001/06.stdout.log'],'boundary':'原调度host端口保持，cleanupForChart真实类/cache，取消闭包按原实际API同身份返回；原Error[]从实际报告入口只读观察。'},{'id':'MAPS-METADATA-AFTER-DISPOSE','state':'production_regression_14_original_failures_preserved','evidence':['maps-retired-metadata-counterexamples-r001.json'],'next':'root另行单G2生产准入，本测试维护lane保持只读生产'},{'id':'LEGACY-POLICY-EIGHT-CASES','state':'r002_candidate_pending_root_freeze_and_independent_delta','evidence':['legacy-policy-proposal-r001.json','legacy-policy-proposal-r002.json','policy-proposal-structure-check-r002.json']},{'id':'ORIGINAL-DENOMINATORS','state':'preserved_no_closure','evidence':['legacy53-entry-mapping-r001.json']}],'scope_delta':None})
print(json.dumps({'archive':archive,'changed':len(changed),'diff_lines':len(diff.splitlines()),'exit_codes':[x['exit_code']for x in rows],'derived_exit':derived['rows'][0]['exit_code']},ensure_ascii=False))
