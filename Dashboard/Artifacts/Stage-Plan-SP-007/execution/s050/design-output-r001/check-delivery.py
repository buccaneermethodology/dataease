import datetime,hashlib,json,pathlib,subprocess
root=pathlib.Path.cwd();session=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=session/'design-output-r001'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p:json.loads(p.read_text())
cases=read(session/'cases-r001.json');trace=read(session/'source-trace-r001.json');fixtures=read(out/'fixtures-r001.json');index=read(out/'probe-index-r001.json')
assert sha(out/'fixtures-r001.json')==cases['fixtures_sha256']
assert sha(session/'cases-r001.json')==trace['frozen_cases']['sha256']==index['cases_sha256']
assert sha(out/'probe-index-r001.json')==trace['probe_index']['sha256']
all_ids=[x['id'] for key in ['cases','integration_cases','async_traces','tool_cases','controls'] for x in cases[key]]
assert len(set(all_ids))==len(all_ids)==235
fixture_by_id={x['id']:x for x in fixtures['fixtures']}
assert len(fixture_by_id)==159==len(cases['cases'])
for case in cases['cases']:
 fixture=fixture_by_id[case['fixture_id']]
 encoded=json.dumps(fixture,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
 assert hashlib.sha256(encoded).hexdigest()==case['fixture_sha256']
assert len([x for x in cases['cases'] if x['id'].startswith('S050-EMPTY-')])==96
assert len(cases['async_traces'])==60
assert len(cases['tool_cases'])==7
assert len(cases['integration_cases'])==4
for source in trace['sources']:
 assert sha(root/source['path'])==source['sha256'],source['path']
 if source['snapshot']:assert sha(root/source['snapshot'])==source['sha256']
for run in index['runs']:
 assert run['control_observed'] and run['execution_error'] is None
 for stream in ['stdout','stderr']:assert (out/run[stream]).is_file()
 if run['cleanup']:assert run['cleanup']['descriptors_restored'] and run['cleanup']['temp_removed'] and not run['cleanup']['cleanup_errors']
for source in index['executed_sources']:assert sha(root/source['path'])==source['sha256']
for script in index['probe_scripts']:assert sha(out/script['path'])==script['sha256']
f=read(out/'probe-functions-result-r001.json');i=read(out/'probe-integration-result-r001.json')
assert (f['total'],f['passed'],f['failed'])==(159,143,16)
assert (i['total'],i['passed'],i['failed'])==(4,3,1)
assert f['spec_sha256']==sha(session/'cases-r001.json')==i['spec_sha256']
check=subprocess.run(['git','diff','--check','--',str(session.relative_to(root)/'design-r001.md'),str(session.relative_to(root)/'cases-r001.json'),str(session.relative_to(root)/'source-trace-r001.json')],cwd=root,capture_output=True,text=True)
assert check.returncode==0
for name in ['design-r001.md','cases-r001.json','source-trace-r001.json']:
 for number,line in enumerate((session/name).read_text().splitlines(),1):assert line==line.rstrip(),(name,number)
report={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'result':'design_delivery_self_check_pass','scope':'三件及设计probe的完整性自检，独立预审未执行','case_identity_count':235,'case_categories':{'public_function':159,'integration':4,'async_trace':60,'tool':7,'control':5},'source_digest_checks':len(trace['sources']),'entry_source_test_unchanged':27,'source_snapshots':sum(x['snapshot'] is not None for x in trace['sources']),'probe_runs':len(index['runs']),'goal_state':'active，14/24和QAC02/04保持','next':'停写等待独立预审，由root另行匹配Builder准入'}
(out/'delivery-check-r001.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
files=[session/name for name in ['design-r001.md','cases-r001.json','source-trace-r001.json']]+[p for p in out.rglob('*') if p.is_file() and p.name!='delivery-manifest-r001.json']
manifest={'at':report['at'],'card_sha256':trace['card_sha256'],'files':[{'path':str(p.relative_to(root)),'sha256':sha(p),'bytes':p.stat().st_size} for p in sorted(files)],'state':'Design产物停写，待独立预审','frozen_builder_exclusions':['design-r001.md','cases-r001.json','source-trace-r001.json','design-output-r001/']}
(out/'delivery-manifest-r001.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report,ensure_ascii=False))
