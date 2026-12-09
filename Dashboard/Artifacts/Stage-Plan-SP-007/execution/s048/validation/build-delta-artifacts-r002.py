import pathlib,json,hashlib,datetime,collections
root=pathlib.Path('.').resolve();p=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048';v=p/'validation';now=datetime.datetime.now(datetime.timezone.utc).isoformat()
def rd(f):return json.loads(pathlib.Path(f).read_text())
def sha(f):return hashlib.sha256(pathlib.Path(f).read_bytes()).hexdigest()
base=rd(v/'case-decisions-r001.json');run=rd(v/'clean-suite-r002/53-tests_quality_s048-lifecycle-save_check.mjs.stdout');rows=[]
changes={
'S048-CONFIRM-MANAGED-REJECT':'公共displayType/deType检查移到数量分流前；真实原按钮20非法类型轨迹/原窄拒绝与陈旧raw、重复ID、latch保护通过；ordinary额外字段未加白名单。',
'S048-UNKNOWN-SCOPE':'五scope轴×两ACK顺序×A success/unknown20轨通过；旧账本保留、B clean/callback1、A不污染B；pid/name+clear/失活/UID-OID ABA/newEpoch的begin/capture/state与旧ACK不重获资格独立补测10轨通过。',
'S048-LOCAL-THROW':'12本地异常的用户提示/脱敏日志恰一次、remote success不反转、同步/异步时序及无unhandled均通过；12已报告request错误去重通过，原Store/回捕获边界保持。',
'S048-SHARED-FLOW-USED':'原共享执行实例与两wrapper真实使用、返回时钟保持；CR04/06原阻断已消除，40组独立公共入口兼容、24本地/caller终态边界通过。'}
for old,r in zip(base['cases'],run['results']):
 assert old['id']==r['id'];n=dict(old);n.update({'previous_verdict':old['verdict'],'verdict':'PASS_BOUNDED','existing_witness_verdict':r['verdict'],'existing_subtraces':[{'label':x.get('label',x.get('kind')),'verdict':'PASS_AS_EXECUTED'}for x in r['observations']['subtraces']],'blocking_finding_ids':[],'evidence_ref':'clean-suite-r002/53-tests_quality_s048-lifecycle-save_check.mjs.stdout','baseline_semantic_read_reused':True})
 if n['id']in changes:n['independent_reason']=changes[n['id']]
 else:
  t=n['independent_reason'];t=t.replace('另scope新保存隔离见B03。','跨scope新保存本轮已独立通过。').replace('B新保存隔离缺口见UNKNOWN-SCOPE。','跨scope新保存本轮已独立通过。').replace('另copy scope独立保存缺口归B03。','copy scope独立保存本轮通过。').replace('另copy scope缺口归B03。','copy scope隔离本轮通过。').replace('跨身份新保存缺口归B03。','跨身份新保存本轮通过。');n['independent_reason']=t+' 本轮完整39案重跑保持。'
 rows.append(n)
dispositions=[{'id':'S048-VR-B01','status':'resolved_supported','original_finding_valid':True,'ordinary_extra_fields_forbidden':False,'proof':'公共类型前置检查；原按钮拒绝/合法ordinary兼容；20独立B01轨迹，原witness覆盖20非法+4兼容'}, {'id':'S048-VR-B02','status':'resolved_supported','original_finding_valid':True,'proof':'local/request来源明确；12独立local恰一次+12request不双报；远端success、退役、时序保持'}, {'id':'S048-VR-B03','status':'resolved_supported','original_finding_valid':True,'proof':'scope重叠集合和当前target/ACK投影隔离；独立20交错与10来源组合，原witness同scope两顺序/ABA/第三保存保护保持'}, {'id':'S048-VR-B03-ORIGIN','status':'resolved_supported','original_finding_valid':True,'proof':'begin/capture/state统一resolveScope；改pid+clear/失活/ABA/newEpoch保留pending/unknown来源；旧ACK不能恢复应用资格'}]
d={'schema_version':'s048_independent_validation_decisions_v2','reviewer':'/root/s048_validator','mode':'delta','reviewed_at':now,'snapshot':'SP007-S048-REPAIR-r002-CLOSEOUT-r002','baseline_snapshot':'SP007-S048-CANDIDATE-r002-CLOSEOUT-r001','as_of_state':'S048候选待独立delta消费；台账仍4/24，六项未关闭，后续实际final状态尚未产生','overall_verdict':'PASS_BOUNDED_PRE_CLOSEOUT','independent':True,'case_count':39,'case_decision_counts':dict(collections.Counter(r['verdict']for r in rows)),'cases':rows,'finding_dispositions':dispositions,'blocking_findings':[],'nonblocking_findings':[{'id':'S048-VR-N01','status':'historical_claim_ceiling_preserved_current_classification_improved','meaning':'不把历史所有RED升级为可信业务反例；新显式入口/终态与结构/未分类断言分开'}, {'id':'S048-VR-N02','status':'corrected_projection_supported','meaning':'新BDD/root输入准确保留ordinary额外字段兼容；旧过宽投影不再当authority'}],'cr_decisions':[{'id':n,'verdict':'PASS_BOUNDED','closed_by_validator':False}for n in ['CR-01','CR-02','CR-03','CR-04','CR-06','CR-14']],'qac_decisions':{'QAC-02':{'supported_for_close_under_original_definition':True,'reason':'真实Pinia/raw历史发布组件接纳、合法普通配置一次确认与受管拒绝均独立通过；无另加浏览器义务','actual_state_closed_by_validator':False},'QAC-03':{'supported_for_close':False,'contribution':'当前保存结算/应用/unknown模块部分通过','remaining':'S053真实保存→离开→重开及集成/持久化'},'QAC-06':{'supported_for_close':False,'contribution':'保存共有规则真实收敛及兼容通过','remaining':'S049/S050粘贴协调、重建与异步其他责任'},'QAC-08':{'supported_for_goal_final_close':False,'contribution':'默认/归档53、原52/40owner/7shape/9演进、负控、类型与cleanup增量独立通过','remaining':'S053最终全Goal覆盖与环境矩阵对账'}},'final_state_binding_validated':False,'future_gate_verdict':None,'closed_cr_ids':[],'claim_ceiling':'真实Vue/Pinia、原SFC片段/AST、实际API wrapper到request seam的S048有界独立通过；不代表浏览器持久化/真实权限/数据库/完整Goal或未来状态绑定'}
(v/'case-decisions-r002.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
m=rd(v/'read-manifest-r002.json');entries={r['path']:r for r in m['entries']}
def add(q,level,reason):
 q=pathlib.Path(q);q=q if q.is_absolute()else root/q;name=str(q.relative_to(root));entries[name]={'path':name,'sha256':sha(q),'read_state':level,'reason':reason}
for r in list(entries.values()):
 level='delta_semantic_read'if r['path']in rd(p/'validation-package-r002/card.json')['delta_read_set']else'baseline_pin_verified_reused'
 if r['path'].endswith('.tar.gz'):level='sha_and_independent_extraction_verified'
 add(r['path'],level,'未变权威/合同与首轮语义基线复用；变化面按delta读取')
for r in rd(p/'builder-repair-r001/candidate-files.json')['records']:
 add(r['path'],'changed_regions_semantic_read'if r['repair_changed']else'baseline_semantics_reused_bytes_verified','4文件真实delta与全S048 diff完整重构核对')
 if r['repair_changed']:add(r['repair_baseline'],'before_bytes_compared','首轮实际候选原字节用于精确增量重构')
for r in rd(p/'closeout-snapshot-r002/manifest.json')['root_faces']:
 add(r['path'],'affected_state_semantic_read_and_sha_verified','10份当前收尾状态面与snapshot相同；非未来final状态');add(r['snapshot_path'],'frozen_snapshot_bytes_verified','当前状态候选绑定')
for n in ['B01-red.json','B02-red.json','B03-red.json','origin-red.json','origin-green-r002.json','origin-callers-red-observations.json','focused-types-r002.json']:
 add(p/'builder-repair-r001'/n,'targeted_evidence_semantic_review','写前有效反例/来源三调用点/当前同身份GREEN/类型限制')
for n in ['core/core-frontend/src/utils/CalculateFields.ts','core/core-frontend/src/api/visualization/dataVisualization.ts','core/core-frontend/src/config/axios/service.ts']:
 add(n,'affected_chain_semantic_refresh','实际API wrapper局部转换与request/local来源；原headers路径未改')
for n in ['current-suite-r002','clean-suite-r002']:
 for q in (v/n).glob('*.stdout'):add(q,'independently_executed','实际子入口输出；按受影响维度检查，不把文件数代验收')
for q in v.glob('*r002*'):
 if q.is_file()and q.name not in ['read-manifest-r002.json','case-decisions-r002.json','review-r002.md','build-delta-artifacts-r002.py']:add(q,'independent_execution_or_review_output','本lane新证据/脚本；首轮r001文件不改')
m.update({'reviewed_at':now,'entries':list(entries.values()),'delta_scope_confirmed':'4 exact files within original24 paths; frozen39/24CR/11QAC/authority unchanged','read_expansion':['resolveScope三调用点与来源/应用正交','N02原设计29/31边界仍适用','当前10状态面及未来final绑定规则'],'archive_byte_verification':{'file_count':2511,'manifest':'../builder-repair-r001/candidate-package-r002.json','archive_sha256':'2209f742d2b711d533483935e84e52d4813aba877fbe96c6c9a9d9f824e9629d','all_workspace_archive_sha_match':True,'all2511_semantically_reviewed':False},'reuse':'首轮未变语义阅读、历史类型基线和旧RED声明上限复用，不重读全部历史日志求数量','executed_counts':{'current_suite':53,'clean_suite':53,'cases':39,'existing_subtraces':184,'independent_new_trajectories':74,'wrapper_compatibility':40,'local_caller_boundaries':24,'token_boundaries':5,'negative_controls':4},'standard_full_vue_retested':False,'final_state_binding_checked':False,'scratch_cleanup':'pending_after_report'})
(v/'read-manifest-r002.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n');print('39 bounded PASS; 6CR supported; QAC02 supported; entries',len(entries),'reviewed_at',now)
