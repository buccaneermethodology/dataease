from pathlib import Path
import collections,hashlib,json,re
ROOT=Path('/Users/xiaomei/Documents/projects/dataease');S=ROOT/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052';O=S/'pre-review-output-r002';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();load=lambda p:json.loads(p.read_text());dump=lambda p,x:p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
c=load(S/'cases-r003.json');old=load(S/'cases-r002.json');plans=load(S/'design-output-r003/business-scenarios-r003.json')['scenarios'];files=load(S/'design-output-r003/reusable-fixtures-r003.json')['fixtures'];source=load(S/'legacy-code-inventory-r001.json')['files'];active={t['case_id'] for t in c['planned_tests']}
checks=[]
for i,m in enumerate(c['case_migrations']):
 refs=m.get('target_case_ids',[]);checks.append({'old_case_id':m['old_case_id'],'old_order_and_identity_match':m['old_case_id']==old['cases'][i]['case_id'],'disposition':m['disposition'],'targets':refs,'targets_exist':all(x in active for x in refs),'explicit_noncase_route':m.get('target_spike_family',m.get('target_verification')),'original_obligation_closed':m['original_obligation_closed']})
scenarios=[]
for b in plans:
 raw=(ROOT/b['source_ref']['path']).read_text();r={'scenario_id':b['scenario_id'],'source_sha_matches':sha(ROOT/b['source_ref']['path'])==b['source_ref']['sha256'],'positive_count':sum(t['scenario_id']==b['scenario_id'] and t['project']=='dataease_product_e2e' for t in c['planned_tests'] if 'scenario_id' in t),'helper_negative_count':sum(t['scenario_id']==b['scenario_id'] and t['project']=='real_browser_synthetic_page_helper_contract' for t in c['planned_tests'] if 'scenario_id' in t),'source_not_runtime_dependency':not b['source_ref']['runtime_dependency']}
 if 'MISSING-COLUMNS' in b['scenario_id']:
  baseline=re.search(r"assertTree\(r\.baseline, '(\d+)'",raw).group(1);copied=re.search(r"assertTree\(r\.sourceBeforeCopy, '(\d+)'",raw).group(1)
  r['direction_matches']=b['baseline_threshold']==b['expected']['baseline_threshold']==baseline and b['copied_threshold']==b['expected']['copied_threshold']==copied and b['candidate_threshold']==b['reopened_threshold']==copied
  r['direction']=[baseline,copied]
 r['top_reopened_threshold']=b.get('reopened_threshold');r['expected_restored_threshold']=b['expected'].get('restored_threshold',b['expected'].get('restore_threshold'));r['generic_reopen_conflicts_restore']=r['expected_restored_threshold'] is not None and r['top_reopened_threshold'] not in [None,r['expected_restored_threshold']]
 scenarios.append(r)
fixture_checks=[];paired=[];by={f['case_id']:f for f in files}
for f in files:
 fs=[]
 for name,v in f['files'].items():
  data=v['content'].encode() if v['encoding']=='utf8' else __import__('base64').b64decode(v['content']);fs.append({'name':name,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data)})
 fixture_checks.append({'case_id':f['case_id'],'files':fs,'absent_paths':f['absent_paths']})
 if f['case_id'].endswith('/normal') and f['case_id'].startswith('S052-EVIDENCE/'):
  other=by[f['case_id'][:-6]+'O'];paired.append({'normal':f['case_id'],'optimized':other['case_id'],'same_files':f['files']==other['files'],'same_absent_paths':f['absent_paths']==other['absent_paths']})
summary={'schema_version':'s052_round2_independent_replan_audit_v1','migration_count':len(checks),'unique_old_ids':len(set(x['old_case_id'] for x in checks)),'all_old_order_matches':all(x['old_order_and_identity_match'] for x in checks),'all_targets_exist':all(x['targets_exist'] for x in checks),'dispositions':dict(collections.Counter(x['disposition'] for x in checks)),'original_obligations_not_closed':all(not x['original_obligation_closed'] for x in checks),'planned_tests':len(active),'planned_ids_unique':len(active)==len(c['planned_tests']),'projects':dict(collections.Counter(t['project'] for t in c['planned_tests'])),'scenario_count':len(scenarios),'all_source_sha_match':all(x['source_sha_matches'] for x in scenarios),'all_scenario_product_and_helper_mapped':all(x['positive_count']==x['helper_negative_count']==1 for x in scenarios),'all_41_directions_match':all(x.get('direction_matches',True) for x in scenarios),'direction_counts':dict(collections.Counter('/'.join(x['direction']) for x in scenarios if 'direction' in x)),'generic_reopen_conflicts_restore':[x['scenario_id'] for x in scenarios if x['generic_reopen_conflicts_restore']],'old180_all_sha_match':all(sha(ROOT/x['path'])==x['sha256'] for x in source),'reused_file_fixtures':len(files),'python_pairs':len(paired),'all_normal_O_bytes_equal':all(x['same_files'] and x['same_absent_paths'] for x in paired),'checks':checks,'scenarios':scenarios,'fixture_checks':fixture_checks,'python_pair_checks':paired}
dump(O/'replan-audit-r002.json',summary)
# 原真实wire与新离线schema的结构差异；只记录字段名/布尔/数字，不复制敏感响应。
mvp=next((ROOT/'Dashboard/Artifacts').glob('DT_DM-478391*/S02-F01/MVP-20261027'));wirechecks=[]
for mode,name in [('symbolic-csv','SymbolicFreshUi-wire-r001.json'),('map-stable','RuntimeMapStable-events-r001.json')]:
 p=mvp/'evidence'/name;v=load(p);queries=[]
 for i,w in enumerate(v['wire']):
  path=w.get('upstream',w.get('url',''))
  if 'getData' not in path:continue
  req=json.loads(w['request']);queries.append({'wire_index':i,'has_query_resourceId':'resourceId' in req,'has_request_id':'request_id' in w,'has_chart_id':'id' in req,'has_dataset_id':'tableId' in req,'type':req.get('type')})
 f=by[f'S052-EVIDENCE/{mode}/valid/normal'];new=json.loads(f['files']['events.json']['content']);q=next(x for x in new['wire'] if 'getData' in x['url']);wirechecks.append({'mode':mode,'legacy_ref':{'path':str(p.relative_to(ROOT)),'sha256':sha(p)},'legacy_top_fields':list(v),'query_shape':queries,'legacy_has_save_load_pairs':'save_load_pairs' in v,'new_top_fields':list(new),'new_query_resourceId_present':'resourceId' in json.loads(q['request']),'new_request_id_present':'request_id' in q,'new_save_load_pairs_present':'save_load_pairs' in new})
dump(O/'wire-shape-delta-r002.json',{'schema_version':'s052_round2_wire_shape_audit_v1','legacy_frozen_read_only':True,'normalizer_contract_found':False,'observations':wirechecks,'ceiling':'形态/来源差异，不执行新checker，不重验历史业务金额'})
print(json.dumps({k:v for k,v in summary.items() if k not in ['checks','scenarios','fixture_checks','python_pair_checks']},ensure_ascii=False))
