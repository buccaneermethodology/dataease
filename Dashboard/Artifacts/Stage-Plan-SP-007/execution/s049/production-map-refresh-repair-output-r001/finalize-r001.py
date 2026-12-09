from pathlib import Path
import json,hashlib,tarfile,subprocess,datetime,difflib
root=Path('/Users/xiaomei/Documents/projects/dataease');out=Path(__file__).resolve().parent;base=out.parent
sha=lambda data:hashlib.sha256(data).hexdigest()
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
def write(name,value):
 (out/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
def ref(file):
 return {'path':str(file.relative_to(root)),'sha256':sha(file.read_bytes())}
def read(name):return json.loads((out/name).read_text())
def objects(file):
 source=file.read_text();decoder=json.JSONDecoder();result=[]
 for index,char in enumerate(source):
  if char=='{'and(index==0 or source[index-1]=='\n'):
   try:value,end=decoder.raw_decode(source[index:]);result.append(value)
   except ValueError:pass
 return result
binding=read('baseline-bindings.json');candidate=read('candidate-files.json');affected=read('run-results.json');green=read('green-r002/stdout.log');red=read('red-r003/stdout.log');static=read('static-checks.json')+read('final-static-checks.json')
assert all(row['exit_code']==0 for row in static)
assert all(row['exit_code']==0 and row['reason']is None for row in affected['rows'])
assert affected['source_drift']==[]and affected['tmp_removed']
assert(green['passed'],green['failed'],green['execution'])==(317,0,0)
assert(red['passed'],red['failed'],red['execution'])==(317,0,0)
assert(green['map_refresh']['passed'],green['map_refresh']['failed'],green['map_refresh']['execution'])==(35,0,0)
assert(red['map_refresh']['passed'],red['map_refresh']['failed'],red['map_refresh']['execution'])==(8,27,0)
assert(green['supplemental_controls']['passed'],green['supplemental_controls']['failed'],green['supplemental_controls']['execution'])==(14,0,0)
assert(red['supplemental_controls']['passed'],red['supplemental_controls']['failed'],red['supplemental_controls']['execution'])==(6,8,0)
for name,code in [('red-r003',1),('green-r002',0)]:
 report=read(name+'/results.json');assert report['rows'][0]['exit_code']==code and report['rows'][0]['reason']is None and report['source_drift']==[]and report['tmp_removed']
assert read('red-r003/input.json')['archives'][-1]==read('green-r002/input.json')['archives'][-1]
contract=json.loads((base/'map-refresh-cases-r001.json').read_text())
assert [row['id']for row in green['map_refresh']['records']]==[row['id']for row in contract['cases']]
assert [row['id']for row in red['map_refresh']['records']]==[row['id']for row in contract['cases']]
assert [(row['id'],row['fault'])for row in green['records']]==[(row['id'],row['fault'])for row in red['records']]
write('case-mapping.json',{'frozen_addendum':ref(base/'map-refresh-cases-r001.json'),'original_317_identity_preserved':True,'original_records':[{'fixture_id':row['id'],'fault':row['fault'],'red_verdict':red['records'][index]['verdict'],'green_verdict':row['verdict']}for index,row in enumerate(green['records'])],'new_35':[{'id':case['id'],'fixture_id':case['fixture_id'],'window':case['window'],'retirement':case['retirement'],'expected':case['expected'],'red':red['map_refresh']['records'][index],'green':green['map_refresh']['records'][index]}for index,case in enumerate(contract['cases'])],'supplemental_14':[{'id':row['id'],'red':red['supplemental_controls']['records'][index],'green':row}for index,row in enumerate(green['supplemental_controls']['records'])]})
# 原317完整main字节保持，测试更改只在loader受控端口、路由壳与新增分列部分。
old=(out/'maps-check-before-r001.mjs').read_text();new=(root/binding['sources'][1]['path']).read_text();oldmain=old[old.index('let passed = 0,'):old.index('console.log(JSON.stringify({ passed, failed, execution, records }')];newmain=new[new.index('let passed = 0,'):new.index('const refreshRecords = []')];newmain=newmain.replace("if (!process.argv.includes('--map-refresh-only')) {\n",'',1);assert newmain.endswith('}\n');newmain=newmain[:-2];assert oldmain==newmain
write('assertion-preservation.json',{'captured_at':now(),'method':'原317 main完整字节对比，仅去除map-refresh-only开发路由外壳；默认argv执行原完整main','original_main_sha256':sha(oldmain.encode()),'current_main_sha256':sha(newmain.encode()),'original_main_bytes':len(oldmain.encode()),'exact_match':True,'normal_argv':['node','tests/filter-copy-mvp-maps/check.mjs'],'runtime_original_records':317})
testpath=binding['sources'][1]['path'];testdiff=''.join(difflib.unified_diff(old.splitlines(keepends=True),new.splitlines(keepends=True),fromfile='a/'+testpath,tofile='b/'+testpath));(out/'maps-maintenance-r001.diff').write_text(testdiff)
with tarfile.open(out/'map-refresh-tests-r003.tar.gz')as tar:
 testfiles=[{'path':m.name,'sha256':sha(tar.extractfile(m).read())}for m in tar.getmembers()]
for row in testfiles:assert sha((root/row['path']).read_bytes())==row['sha256']
write('test-snapshot-manifest-r003.json',{'archive':ref(out/'map-refresh-tests-r003.tar.gz'),'file_count':len(testfiles),'files':testfiles,'owned_test_count':1,'read_only_addendum_count':1,'composition':'固定基础003bba + 完整生产r008 + lifecycle r009 928bd3 + legacy r001 c7487 + 本精确r003叠加；两G2 formal oracle当前原件只读，本lane使用冻结旧版本'})
candidate.update({'write_paths_upper_bound':[row['path']for row in binding['sources']],'changed_production_paths':1,'changed_test_paths':1,'test_files':[{'path':testpath,'before_sha256':binding['sources'][1]['sha256'],'after_sha256':sha(new.encode())}],'test_snapshot':ref(out/'map-refresh-tests-r003.tar.gz'),'test_snapshot_manifest':ref(out/'test-snapshot-manifest-r003.json'),'test_diff':{**ref(out/'maps-maintenance-r001.diff'),'lines':len(testdiff.splitlines())},'claim_ceiling':'F01三个普通map刷新窗口的生产r008候选与明确Node/SDK seam自验，独立窄Delta和完整733/147由root继续'})
write('candidate-files.json',candidate)
# 修正开发保全候选的路径，使其仍指向当轮字节。
dev=read('candidate-files-dev001.json')
for key,filename in [('production_archive','production-candidate-source-r008.tar-dev001.gz'),('source_manifest','production-source-manifest-r008-dev001.json'),('minimal_diff','map-refresh-repair-r001-dev001.diff'),('full_goal_diff','candidate-full-r008-dev001.diff')]:
 dev[key]['path']=str((out/filename).relative_to(root));assert sha((out/filename).read_bytes())==dev[key]['sha256']
write('candidate-files-dev001.json',dev)
legacy=[]
for row in affected['rows'][:5]:
 report=objects(root/row['stdout']['path'])[0]
 legacy.append({'name':row['name'],'argv':row['argv'],'exit_code':row['exit_code'],'passed':report.get('passed',report.get('pass')),'failed':report.get('failed',report.get('semantic_failures',report.get('assertion_failures'))),'execution_errors':report.get('execution',report.get('execution_errors')),'supplemental_passed':report.get('supplemental_r013_passed'),'stdout':row['stdout']})
assert [row['passed']for row in legacy]==[57,21,31,10,6]
controls=read('metadata-handle-control-result-r001.json');assert len(controls['results'])==6
for row in controls['results']:
 if 'retire'in row:assert row['beforeSuccessor']['returned']is False and row['afterSuccessor']['returned']is False and row['successorMetadataReturned']is True
 else:assert row['metadataReturned']is True and row['metadataIdentityStable']is True
reports=[json.loads((root/row['stdout']['path']).read_text())for row in affected['rows']if 'report_summary'in row];traces=[row for report in reports for row in report['results']]
assert len(traces)==32 and len({row['id']for row in traces})==32 and all(row['execution_verdict']=='ok'and row['behavior_verdict']=='pass'for row in traces)
trace_summary={'invocations':len(reports),'unique_traces':32,'behavior_passed':32,'execution_errors':0,'trace_ids':[row['id']for row in traces],'per_invocation':[{'name':row['name'],'exit_code':row['exit_code'],**row['report_summary']}for row in affected['rows']if 'report_summary'in row]}
write('targeted-trace-summary.json',trace_summary)
stages=[]
for name in ['red-r001','red-r002','red-r003','green-dev002','green-dev003','green-r001','green-r002']:
 result=read(name+'/results.json');row={'stage':name,'result':ref(out/name/'results.json'),'input':ref(out/name/'input.json'),'actual_child_exit':result['rows'][0]['exit_code'],'source_drift':result['source_drift'],'tmp_removed':result['tmp_removed']}
 try:
  report=read(name+'/stdout.log');row['observed']={'original_passed':report['passed'],'original_failed':report['failed'],'original_execution':report['execution'],'refresh':{k:report['map_refresh'][k]for k in ['passed','failed','execution']},'supplemental':{k:report['supplemental_controls'][k]for k in ['passed','failed','execution']}}
 except ValueError:row['observed']=None
 stages.append(row)
write('development-and-recovery.json',{'stages':stages,'credible_final_red':'red-r003','matching_final_green':'green-r002','same_test_archive':ref(out/'map-refresh-tests-r003.tar.gz'),'development_limits':['red-r001原35为27语义失败/0执行，但两个补充正常刷新控制错误要求已释放bridge后的metadata可读，已修正为刷新前metadata观察；该轮不承担最终同源RED。','red-r002真实child exit1、stdout为空，旧生产晚到geo异常后的诊断抛错造成异步拒绝。该轮保留execution失败证据，不作可信RED。','r003只在有界刷新测试load期间记录具名诊断sentinel到该case observation，并强制无故障路径拒绝数为0。未知拒绝继续失败。','开发指令路径拼写、Prettier模块入口及一次测试字符串语法在冻结前修正，最终测试语法和定向lint已实际通过。']})
write('finding-dispositions.json',{'schema_version':'s049_map_refresh_dispositions_v1','production_version':'r008','items':[{'finding_id':'S049-IMPL-r001-F01','disposition':'三个普通map刷新窗口的生产修复候选与有据自验','original_cr':['CR-05','CR-07'],'original_qac':['QAC-04','QAC-08'],'source':'renderChart统一失活普通map代次；两timer纳入CleanupScope及组件退役；callback入口与draw返回资格门；晚到真实资源按实际Scene/Plot身份去重并保留有限报告。','evidence':ref(out/'case-mapping.json'),'independent_delta':'待root安排，当前Builder自验不能替代'}],'SDK_identity_choice':'L7使用既有公开getScene返回的Scene身份，L7Plot使用实际实例身份；无底层Scene空wrapper不贡献SDK释放证据；当前共享Scene保持到当前owner退役；已经退役的SDK scope和strict bridge报告复用其原完成状态。','policies':'SDK已进入后抛错保留partial_unknown且进入一次；destroy取值阶段明确调用前故障最多两次，保留原sentinel身份；pending await不借旧terminal代答。','original_denominators':{'CR':24,'QAC':11,'Sessions':7,'cases':89,'traces':733,'slots':147,'fixtures':51,'closed_CR':10,'closed_QAC':['QAC-02']}})
write('results.json',{'schema_version':'s049_production_map_refresh_repair_results_v1','captured_at':now(),'production_archive':candidate['production_archive'],'source_manifest':candidate['source_manifest'],'candidate_files':ref(out/'candidate-files.json'),'frozen_final_test':ref(out/'map-refresh-tests-r003.tar.gz'),'matching_final_RED_GREEN':{'RED':stages[2],'GREEN':stages[-1]},'legacy_maps':{'original_records':317,'pass':317,'semantic_fail':0,'execution_error':0},'new_map_refresh':{'records':35,'pass':35,'fail':0,'execution_error':0},'supplemental_controls':{'records':14,'pass':14,'fail':0,'execution_error':0},'other_legacy':legacy,'metadata_controls':{'count':6,'exit_code':0,'result':ref(out/'metadata-handle-control-result-r001.json'),'test_version':'受影响回归run-input精确r002，最终维护maps采用r003，二者有独立冻结归档'},'affected_trace_summary':trace_summary,'affected_input':ref(out/'run-input.json'),'affected_run_results':ref(out/'run-results.json'),'static_checks':static,'development_and_recovery':ref(out/'development-and-recovery.json'),'claim_ceiling':'F01局部生产修复r008候选及Node真实SFC/handler与显式SDK/DOM seam自验；完整733/147、正常54入口及独立窄Delta由root继续。','evidence_limits':['SDK记录只证明实例API进入/返回与既有unknown，L7Plot内部Scene释放没有从stub字段推断。','跨G2控制使用明确空返回G2端口，仅贡献跨library普通map失效；真实G2的既有renderer和component回归另行实际运行。','AST仅为刷新控制暴露myChart与cleanup原Error[]只读观察；SDK/DOM依旧具名seam。','原S04932条behavior通过，7条资源单trace各自policy_unobserved=5，实际exit0，整体政策结论等待root全量同源运行。','本轮没有浏览器/真实SDK初始化/堆内存运行证据，四核心严格类型和22路径语法有各自范围。'],'independent_validation':False,'original_obligations_unchanged':True})
(out/'handoff.md').write_text(f'''# S049 普通地图刷新生产候选 r008

本轮处理独立实现审查 S049-IMPL-r001-F01 的三个普通刷新窗口。生产仅修改 ChartComponentG2Plot.vue，维护测试仅修改 tests/filter-copy-mvp-maps/check.mjs。

## 实现与实际身份

真实 renderChart 入口推进普通map代次，覆盖同library、另一地图library及G2后继。普通L7/L7Plot的timer、已经进入的draw返回和组件/handle退役使用本地CleanupScope。过期返回不能赋myChart，旧callback和resetLoading受当前代资格限制。

L7沿公开getScene判断底层Scene身份，L7Plot按真实实例身份登记SDK清理。不同wrapper共享当前Scene时保留当前owner，旧Scene已经退役时沿其原SDK/bridge报告避免再次进入。空Scene wrapper没有新SDK释放证据。晚到新资源进入独立身份清理scope，等待返回期间报告保持未终结，释放之后读回实际结果。SDK进入后抛错保留partial_unknown和一次进入，明确destroy取值前故障使用原两轮预算并保留首错对象身份。

## 同测试快照的RED和GREEN

最终测试快照为map-refresh-tests-r003.tar.gz。两个正式默认argv均为 node tests/filter-copy-mvp-maps/check.mjs。

| 范围 | 固定r007 RED | 固定r008 GREEN |
| --- | --- | --- |
| 原317条 | 317通过、0失败、0执行错误 | 317通过、0失败、0执行错误 |
| 冻结35条补充 | 8通过、27语义失败、0执行错误 | 35通过、0失败、0执行错误 |
| 14条额外控制 | 6通过、8语义失败、0执行错误 | 14通过、0失败、0执行错误 |
| 实际子进程退出码 | 1 | 0 |

原317 main完整字节保持，默认入口完整执行。35条身份、fixture、窗口及retirement与冻结addendum逐项一致，新增结果独立分列，失败影响真实exit。

14条控制包含正常刷新/resize、共享当前Scene、已退役Scene不同wrapper、空area/尺寸/geo、跨地图library、跨G2空端口、晚到geo错误与诊断抛错以及两类有限SDK清理故障。诊断sentinel被局部观察并记入case，r007对应case明确FAIL且观察到一次诊断拒绝，r008对应观察为空且PASS；未知拒绝继续失败。

开发red-r001的两个补充metadata观察错误已修正，原35条的27个语义失败证据保留。red-r002因旧生产未隔离诊断产生异步拒绝，真实exit1且无完整stdout，原件保留为执行失败，不承担最终可信RED。最终r003重新匹配RED/GREEN。开发和恢复记录见development-and-recovery.json。

## 其它实际验证

- 旧dot57、paste21、renderers31、tooltip10、component6主加8补充控制均通过，5条入口实际exit0。
- 原六metadata动作通过，旧dispose/stale handle不会借后继复活，健康active且请求settled可读同metadata对象。
- 原S049定向18次调用、32条唯一trace，behavior32通过、execution error0，全部实际exit0。7条资源单trace仍各保留5类policy not_observed，完整政策由root全量运行继续。
- 22路径SFC/TS语法、G2Plot定向lint、四核心严格类型、测试语法及diff-check通过。最终测试变更后额外再跑语法与diff-check，7次静态命令均exit0。
- 每次隔离运行保留精确归档、逐文件读集、fixture/argv、真实子进程退出码、timeout与finally清理。最终maps读集2551文件，源摘要无漂移，自有tmp均删除。

## 冻结交付与后续

完整r008归档SHA-256为 `{candidate['production_archive']['sha256']}`，2334生产源，fingerprint为 `{candidate['production_archive']['fingerprint']}`。

r007→r008最小生产diff为{candidate['minimal_diff']['lines']}行、1生产路径。原S049工作树基线→r008完整生产diff为{candidate['full_goal_diff']['lines']}行、22路径。维护maps最小diff、最终r003精确测试归档、逐文件清单和35身份映射均在本目录。

测试运行真实Vue SFC与真实map handlers，SDK/DOM继续使用原具名seam。跨G2空端口仅贡献失活控制，完整G2由原实际回归入口贡献。真实浏览器、SDK内部释放与堆内存未在本轮验证。

两formal G2 oracle runner及其支持目录由另一lane独占，本lane只使用冻结旧版本，完整733/147、正常54入口与最终独立窄Delta由root继续。原24CR、11QAC、七Session、89case、733trace、147slot、51fixture以及10/24和QAC-02关闭集合保持。

最终bindings/readback写入并读回后，本lane停写。
''')
# 最终主树/归档/旧证据保护。
manifest=read('production-source-manifest-r008.json')
with tarfile.open(root/candidate['production_archive']['path'])as tar:archived={m.name:tar.extractfile(m).read()for m in tar.getmembers()}
assert len(archived)==len(manifest['files'])==2334
for row in manifest['files']:assert sha(archived[row['path']])==row['sha256']==sha((root/row['path']).read_bytes())
assert sha((root/candidate['production_archive']['path']).read_bytes())==candidate['production_archive']['sha256']
for row in binding['old_artifacts']:assert sha((root/row['path']).read_bytes())==row['sha256']
for row in binding['sources']:
 assert subprocess.check_output(['git','ls-files','--stage','--',row['path']],cwd=root,text=True).strip()==row['index_entry']
 assert oct((root/row['path']).stat().st_mode&0o777)==row['mode']
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()==binding['head']
protected_archives={}
for filename in ['run-input.json','red-r003/input.json','green-r002/input.json']:
 for row in read(filename)['archives']:protected_archives[row['path']]=row['sha256']
for path,digest in protected_archives.items():assert sha((root/path).read_bytes())==digest
legacy_files=json.loads((base/'legacy-regression-output-r001/candidate-files.json').read_text())['test_snapshot_files']
for row in legacy_files:
 if row['path']!=testpath:assert sha((root/row['path']).read_bytes())==row['sha256']
assert sha((out/'source-before-r007.vue').read_bytes())==binding['sources'][0]['sha256']
assert sha((out/'maps-check-before-r001.mjs').read_bytes())==binding['sources'][1]['sha256']
files=[ref(file)for file in sorted(out.rglob('*'))if file.is_file()and file.name not in ['final-artifact-bindings.json','final-readback.json']]
write('final-artifact-bindings.json',{'captured_at':now(),'files':files,'artifact_count':len(files),'production_archive':candidate['production_archive'],'final_test_archive':ref(out/'map-refresh-tests-r003.tar.gz'),'claim_ceiling':'Builder最终自读回，独立窄Delta与最终Validation由root继续'})
for row in files:assert sha((root/row['path']).read_bytes())==row['sha256']
write('final-readback.json',{'captured_at':now(),'verdict':'builder_readback_pass','artifact_bindings':ref(out/'final-artifact-bindings.json'),'artifacts_rehashed':len(files),'production_sources_archive_and_worktree_rehashed':2334,'old_artifacts_rehashed':len(binding['old_artifacts']),'frozen_other_legacy_test_files_rehashed':len(legacy_files)-1,'protected_archives_rehashed':len(protected_archives),'final_map_test_files_rehashed':len(testfiles),'head_unchanged':True,'source_index_and_mode_unchanged':True,'source_before_matches_r007':True,'maps_before_matches_frozen_legacy':True,'source_drift':[],'all_recorded_tmp_removed':all(stage['tmp_removed']for stage in stages)and affected['tmp_removed'],'all_runtime_commands_exited':True,'affected_runtime_command_count':len(affected['rows']),'static_command_count':len(static),'production_writes':1,'test_writes':1,'full_goal_changed_paths':22,'original_317_preserved':True,'new_35_green':True,'extra_14_green':True,'credible_matching_RED_GREEN':True,'independent_validation':False,'write_state':'此readback写入后停写，等待root接收'})
print(json.dumps({'final_readback':ref(out/'final-readback.json'),'artifact_bindings':ref(out/'final-artifact-bindings.json'),'archive':candidate['production_archive'],'tests':ref(out/'map-refresh-tests-r003.tar.gz'),'artifacts':len(files),'targeted_traces':32,'old_artifacts_rehashed':len(binding['old_artifacts'])},ensure_ascii=False))
