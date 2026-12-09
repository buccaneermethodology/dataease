from pathlib import Path
import json,hashlib,tarfile,subprocess,datetime
root=Path('/Users/xiaomei/Documents/projects/dataease');out=Path(__file__).resolve().parent;base=out.parent
sha=lambda data:hashlib.sha256(data).hexdigest()
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
def write(name,value):
 (out/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
def ref(file):
 return {'path':str(file.relative_to(root)),'sha256':sha(file.read_bytes())}
def objects(file):
 source=file.read_text();decoder=json.JSONDecoder();result=[]
 for index,char in enumerate(source):
  if char=='{'and(index==0 or source[index-1]=='\n'):
   try:value,end=decoder.raw_decode(source[index:]);result.append(value)
   except ValueError:pass
 return result
run=json.loads((out/'run-results.json').read_text());candidate=json.loads((out/'candidate-files.json').read_text());binding=json.loads((out/'baseline-bindings.json').read_text());static=json.loads((out/'static-checks.json').read_text())
assert len(run['rows'])==28 and run['source_drift']==[] and run['tmp_removed']
assert all(row['exit_code']==0 for row in static)
assert all(row['reason']is None for row in run['rows'])
legacy=[]
for row in run['rows'][:6]:
 report=objects(root/row['stdout']['path'])[0]
 legacy.append({'name':row['name'],'argv':row['argv'],'exit_code':row['exit_code'],'passed':report.get('passed',report.get('pass')),'failed':report.get('failed',report.get('semantic_failures',report.get('assertion_failures'))),'execution_errors':report.get('execution',report.get('execution_errors')),'supplemental_passed':report.get('supplemental_r013_passed'),'stdout':row['stdout']})
assert [row['passed']for row in legacy]==[57,317,21,31,10,6]
assert all(row['exit_code']==0 for row in legacy)
maps=objects(out/'02-legacy-maps.stdout.log')[0]
map_actions={action:[row for row in maps['records']if row['fault']==action]for action in ['C2V001-handle-dispose','C2V001-handle-unmount','C2V001-handle-stale']}
assert all(len(rows)==7 and all(row['verdict']=='PASS'for row in rows)for rows in map_actions.values())
controls=json.loads((out/'metadata-handle-control-result-r001.json').read_text())
assert len(controls['results'])==6
for row in controls['results']:
 if 'retire'in row:
  assert row['beforeSuccessor']['returned']is False and row['afterSuccessor']['returned']is False and row['successorMetadataReturned']is True
 else:assert row['metadataReturned']is True and row['metadataIdentityStable']is True
reports=[json.loads((root/row['stdout']['path']).read_text())for row in run['rows']if 'report_summary'in row]
trace_rows=[row for report in reports for row in report['results']]
unique={row['id']:row for row in trace_rows}
assert all(row['execution_verdict']=='ok'and row['behavior_verdict']=='pass'for row in trace_rows)
trace_summary={'invocations':len(reports),'selected_with_repeats':len(trace_rows),'unique_traces':len(unique),'behavior_passed_with_repeats':sum(row['behavior_verdict']=='pass'for row in trace_rows),'execution_errors':0,'policy_unobserved_by_invocation':[{ 'name':row['name'],'exit_code':row['exit_code'],'policy_unobserved':row['report_summary']['policy_unobserved'],'policy_failures':row['report_summary']['policy_failures'],'overall_verdict':row['report_summary']['overall_verdict']}for row in run['rows']if 'report_summary'in row],'trace_ids':sorted(unique)}
write('legacy-summary.json',{'legacy':legacy,'map_actions':map_actions,'all_map_records':317,'map_semantic_failures':0,'map_execution_errors':0})
write('targeted-trace-summary.json',trace_summary)
write('finding-dispositions.json',{'schema_version':'s049_metadata_repair_dispositions_v1','production_version':'r007','items':[{'finding':'原七地图dispose/unmount后metadata未拒绝共14条','disposition':'生产候选已修复并自验','evidence':ref(out/'legacy-summary.json'),'independent_final_validation':'待root安排匹配r007最终独立Validation'},{'finding':'旧dispose/stale handle可借后继全局bridge重新返回metadata','disposition':'本prepare局部资格检查已阻断，map/G2原六动作控制通过','evidence':ref(out/'metadata-handle-control-result-r001.json')},{'finding':'健康active handle请求settled后的合法metadata读取','disposition':'保留原动态isCurrent资格，map/G2均可读原同对象','evidence':ref(out/'metadata-handle-control-result-r001.json')}],'g2_error_choice':'G2失活沿既有paste_cancelled；地图保留paste_map_cancelled。该分支为intake允许的实现选择，独立review未新增G2错误文案oracle。','source_scope':'仅ChartComponentG2Plot.vue的metadata getter新增4行；本轮未改变SDK清理预算与原unknown策略。','original_scope':{'cr':24,'qac':11,'sessions':7,'case':89,'trace':733,'slot':147,'fixture':51,'closed_cr':10,'closed_qac':['QAC-02']}})
write('results.json',{'schema_version':'s049_production_metadata_repair_results_v1','captured_at':now(),'production_version':'r007','production_archive':candidate['production_archive'],'candidate_files':ref(out/'candidate-files.json'),'changed_production_paths':1,'legacy':legacy,'metadata_controls':{'count':6,'exit_code':run['rows'][6]['exit_code'],'result':ref(out/'metadata-handle-control-result-r001.json')},'targeted_trace_summary':trace_summary,'static_checks':static,'runtime_run_results':ref(out/'run-results.json'),'runtime_read_set_count':run['read_set_count'],'source_drift':run['source_drift'],'tmp_removed':run['tmp_removed'],'timeout_count':sum(row['reason']=='timeout'for row in run['rows']),'claim_ceiling':'单文件生产r007候选与有界自验；完整733/147及最终独立Validation由root继续。','limits':['真实SFC与生产AST提取经Node/VM运行，SDK/DOM采用冻结测试具名seam。','component resize调度仍为具名host double；生产cleanup回报入口的观察为只读AST插入。','本轮四核心严格类型范围及22路径语法通过，完整前端类型与浏览器/真实SDK/堆内存未在本轮验证。','部分单case政策覆盖保留not_observed，逐调用原退出码在run-results.json中。'],'original_obligations_unchanged':True,'independent_validation':False})
policy=[row for row in trace_summary['policy_unobserved_by_invocation']if row['policy_unobserved']]
(out/'handoff.md').write_text(f'''# S049 metadata 生命周期单路径生产候选 r007

本轮交付生产 r007 候选。ChartComponentG2Plot.vue 的 metadata getter 新增4行，使用本次 prepare 的 alive、组件卸载状态及原动态 isCurrent() 判断资格，之后继续执行原地图 bridge 已知失败检查。

地图失活保留 paste_map_cancelled，G2 失活沿既有 paste_cancelled。这是 intake 允许范围内的实现选择。合法 candidate/active handle 继续返回原 metadata 对象，已采用且原请求 settled 的场景按原 wrapper 动态资格仍可读取。

## 实际验证

- 固定基础包、完整2334源 r007、冻结 lifecycle-observer-tests-r009 与 legacy-regression-tests-r001 依次组合到自有临时树，只复用已装 node_modules。
- 六旧入口实际退出码均为0。dot 57、maps 317、paste 21、renderers 31、tooltip 10、component 6主控制和8补充控制通过。原 maps dispose/unmount 14条恢复，stale 7条保持，317条全部通过。
- 独立review原六动作控制以固定新预期执行，map/G2 dispose和stale旧handle在后继前后均拒绝，后继健康handle可读，active且请求settled仍可读同一metadata对象。
- 原 S049 定向调用{len(reports)}次，执行{len(trace_rows)}条、去重{len(unique)}条轨迹，behavior全部pass，execution error为0。逐调用policy_unobserved和实际退出码保存在targeted-trace-summary.json。存在未观察政策的调用数为{len(policy)}。
- 实际22路径SFC/TS语法、单文件定向lint、四核心严格类型及单文件diff-check均退出0。
- 组合读集{run['read_set_count']}文件运行前后无摘要漂移，临时树finally清理完成，全部命令已退出。

## 冻结交付

完整2334源归档为 production-candidate-source-r007.tar.gz，其SHA-256为 `{candidate['production_archive']['sha256']}`，fingerprint为 `{candidate['production_archive']['fingerprint']}`。逐源清单为production-source-manifest-r007.json。

r006到r007仅一个生产路径发生变化，metadata-repair-r001.diff共13行。原S049写前工作树到r007完整diff为candidate-full-r007.diff，共3421行、22路径。写前原字节保存在source-before-r006.vue，写前mode、index entry、HEAD与旧30件摘要在baseline-bindings.json。

## 证据范围与后续

测试执行真实SFC/生产AST接线，SDK/DOM沿冻结测试具名seam。component resize调度继续使用具名host double，cleanup错误回报入口有只读AST观察。完整浏览器、真实SDK初始化与堆内存没有本轮运行证据。

本轮按明确分工只跑定向轨迹，完整733和147槽由root匹配r007统一复验，最终独立Validation仍待安排。四核心严格类型通过仅覆盖该配置的入口。原24CR、11QAC、七Session、89case、733trace、147slot、51fixture以及10/24和QAC-02关闭集合保持。

本lane完成最终bindings与readback后停写，由root继续完整运行、独立Validation及治理收尾。
''')
# 完整生产与受保护输入读回。
manifest=json.loads((out/'production-source-manifest-r007.json').read_text())
with tarfile.open(root/candidate['production_archive']['path'])as tar:
 archived={m.name:tar.extractfile(m).read()for m in tar.getmembers()}
assert len(archived)==len(manifest['files'])==2334
for row in manifest['files']:
 assert sha(archived[row['path']])==row['sha256']==sha((root/row['path']).read_bytes())
assert sha((root/candidate['production_archive']['path']).read_bytes())==candidate['production_archive']['sha256']
for row in binding['old_thirty_artifacts']+binding['test_archives']:
 assert sha((root/row['path']).read_bytes())==row['sha256']
for row in binding['sources']:
 assert subprocess.check_output(['git','ls-files','--stage','--',row['path']],cwd=root,text=True).strip()==row['index_entry']
 assert oct((root/row['path']).stat().st_mode&0o777)==row['mode']
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()==binding['head']
for archive in run['archives']:
 assert sha((root/archive['path']).read_bytes())==archive['sha256']
legacy_manifest=json.loads((base/'legacy-regression-output-r001/candidate-files.json').read_text())['test_snapshot_files']
for row in legacy_manifest:
 assert sha((root/row['path']).read_bytes())==row['sha256']
assert sha((out/'source-before-r006.vue').read_bytes())==binding['sources'][0]['sha256']
files=[ref(file)for file in sorted(out.rglob('*'))if file.is_file()and file.name not in ['final-artifact-bindings.json','final-readback.json']]
write('final-artifact-bindings.json',{'captured_at':now(),'files':files,'artifact_count':len(files),'production_archive':candidate['production_archive'],'claim_ceiling':'Builder最终自读回，独立Validation另行承担'})
for row in files:assert sha((root/row['path']).read_bytes())==row['sha256']
write('final-readback.json',{'captured_at':now(),'verdict':'builder_readback_pass','artifact_bindings':ref(out/'final-artifact-bindings.json'),'artifacts_rehashed':len(files),'production_sources_archive_and_worktree_rehashed':2334,'old_artifacts_rehashed':30,'frozen_legacy_test_files_rehashed':len(legacy_manifest),'protected_archives_rehashed':len(binding['test_archives']),'head_unchanged':True,'source_index_and_mode_unchanged':True,'source_before_matches_r006':True,'runtime_read_set_count':run['read_set_count'],'source_drift':[],'tmp_removed':True,'all_runtime_commands_exited':True,'runtime_command_count':len(run['rows']),'static_command_count':len(static),'production_writes':1,'full_goal_changed_paths':candidate['original_goal_changed_paths'],'independent_validation':False,'write_state':'此readback写入后停写，等待root接收'})
print(json.dumps({'final_readback':ref(out/'final-readback.json'),'artifact_bindings':ref(out/'final-artifact-bindings.json'),'archive':candidate['production_archive'],'targeted_summary':{key:value for key,value in trace_summary.items()if key not in ['trace_ids','policy_unobserved_by_invocation']},'policy_unobserved':policy},ensure_ascii=False))
