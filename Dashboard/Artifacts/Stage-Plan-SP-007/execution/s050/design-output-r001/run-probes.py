import datetime,hashlib,json,pathlib,subprocess,time
root=pathlib.Path.cwd();out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-output-r001'
runs=[]
commands=[('functions',['node',str(out.relative_to(root)/'probe-functions.mjs')],1,'159个真实函数派生合同案，预期当前16个语义失败'),('integration',['node',str(out.relative_to(root)/'probe-integration.mjs')],1,'4条真实session/carrier与payload/target组合案，当前session特殊键反例失败'),('component-healthy',['node',str(out.relative_to(root)/'probe-component.mjs')],0,'真实SFC与独立模型同轨迹、各自字面oracle通过'),('component-model-mutant',['node',str(out.relative_to(root)/'probe-component.mjs'),'--mutate-model'],1,'只修改自有内存模型转移，必须由MODEL_LITERAL_ORACLE拒绝'),('component-sfc-mutant',['node',str(out.relative_to(root)/'probe-component.mjs'),'--mutate-component'],1,'只修改自有内存SFC转移，必须由SFC_LITERAL_ORACLE拒绝')]
for name,argv,expected,purpose in commands:
 start=datetime.datetime.now(datetime.timezone.utc).isoformat();t=time.monotonic();p=subprocess.run(argv,cwd=root,text=True,capture_output=True,timeout=30);elapsed=time.monotonic()-t
 for stream,value in [('stdout',p.stdout),('stderr',p.stderr)]: (out/(name+'.'+stream)).write_text(value)
 error='execution_error' if 'UNKNOWN_MOCK_IMPORT' in p.stderr or 'Error: Build failed' in p.stderr or 'ENOENT' in p.stderr or 'ERR_MODULE_NOT_FOUND' in p.stderr else None
 rows=[json.loads(line) for line in p.stdout.splitlines() if line.startswith('{')]
 cleanup=next((x['harness_cleanup'] for x in rows if 'harness_cleanup' in x),None)
 if cleanup is None:
  cleanup=next((json.loads(line)['harness_cleanup'] for line in p.stderr.splitlines() if line.startswith('{"harness_cleanup"')),None)
 semantic_marker={'functions':'\"failed\":16','integration':'carrier-special-key-lost-through-real-session','component-healthy':'\"result\":\"PASS\"','component-model-mutant':'MODEL_LITERAL_ORACLE','component-sfc-mutant':'SFC_LITERAL_ORACLE'}[name]
 control_ok=p.returncode==expected and error is None and semantic_marker in (p.stdout+p.stderr)
 if name.startswith('component-'):control_ok=control_ok and cleanup is not None and cleanup['descriptors_restored'] and cleanup['temp_removed'] and not cleanup['cleanup_errors']
 runs.append({'id':name,'argv':argv,'cwd':str(root),'started_at':start,'elapsed_seconds':elapsed,'exit':p.returncode,'expected_exit':expected,'purpose':purpose,'execution_error':error,'stdout':name+'.stdout','stderr':name+'.stderr','cleanup':cleanup,'expected_semantic_marker':semantic_marker,'control_observed':control_ok})
source_names=['core/core-frontend/src/custom-component/v-query/Select.vue','core/core-frontend/src/custom-component/filter-copy/query-single-select-observation-async.ts','core/core-frontend/tests/filter-copy-query-observation-component/check.mjs','core/core-frontend/tests/quality/harness-scope.mjs']
executed_sources=[{'path':name,'sha256':hashlib.sha256((root/name).read_bytes()).hexdigest()} for name in source_names]
index={'schema_version':'de_quality_s050_probe_index_v1','runs':runs,'executed_sources':executed_sources,'cases_sha256':hashlib.sha256((out.parent/'cases-r001.json').read_bytes()).hexdigest(),'probe_scripts':[{'path':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in [out/'probe-functions.mjs',out/'probe-integration.mjs',out/'probe-component.mjs']],'exploration_correction':{'initial_attempt':'组件probe首轮生成把mock内vue导入也改为绝对路径，严格resolver拒绝UNKNOWN_MOCK_IMPORT，退出1','classification':'execution_error，未计入可信RED或语义分母','independent_fixture_loading_correction':'后续改为从冻结fixture读取独立模型身份时，自有生成器路径插值错误导致ENOENT，正式wrapper已加ENOENT分类和目标断言fingerprint检查，修正为import.meta.url相对加载并重跑全部五组','fix':'自有生成器对精确已安装vue模块路径声明external，随后健康/单侧变异按正式argv重跑','cleanup':'首轮0挂载，原harness finally返回descriptors_restored=true,temp_removed=true,cleanup_errors=[]；正式每轮清理另见日志'},'claim_ceiling':'设计阶段的最小真实源码证据；正式60异步轨迹及7工具案待准入后，独立预审与验收待后续'}
(out/'probe-index-r001.json').write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'runs':[{'id':r['id'],'exit':r['exit'],'control_observed':r['control_observed'],'execution_error':r['execution_error']} for r in runs]},ensure_ascii=False))
if not all(r['control_observed'] for r in runs):raise SystemExit(1)
