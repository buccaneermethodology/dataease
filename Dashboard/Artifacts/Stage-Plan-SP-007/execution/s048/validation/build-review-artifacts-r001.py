import pathlib,json,hashlib,datetime,collections,subprocess
root=pathlib.Path('.').resolve();p=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048';v=p/'validation';now=datetime.datetime.now(datetime.timezone.utc).isoformat()
def read(f):return json.loads(pathlib.Path(f).read_text())
def sha(f):return hashlib.sha256(pathlib.Path(f).read_bytes()).hexdigest()
cases=read(p/'cases-r002.json')['cases'];run=read(v/'suite-r001/53-tests_quality_s048-lifecycle-save_check.mjs.stdout');rows=[]
notes={
'PINIA-UNDO':'真实Pinia两snapshot后undo/redo，open/readDesign/query允许、宽度550→580、历史数不增；与发布根案共同支持。',
'HISTORY-PUBLISHED-ROOT':'实际prepareHistory→commitHistory→snapshotPublish，选中raw与发布raw相同；reader/query接纳；后续redo由PINIA案交叉见证。',
'MANIFEST-OWNERSHIP':'未append、JSON克隆无Manifest、跨epoch拒绝；边界undo/redo不增revision。',
'CONFIRM-DATE':'合法日期实际原按钮一次确认，dialog关闭、cache+1、事件一对。',
'CONFIRM-MULTIPLE':'合法多选实际原按钮一次确认，dialog关闭、cache+1、事件一对。',
'CONFIRM-MULTI-CONDITION':'合法双条件及原addOperation删除最后条件均一次确认；curComponent=null时无未处理nextTick错误。',
'CONFIRM-MANAGED-POSITIVE':'合法窄单选原按钮后仍open，实际Store发布组件reader/query允许。',
'CONFIRM-MANAGED-REJECT':'现有11补充轨迹通过；独立反例发现多条件unknown/numeric display与非法deType经legacy发布，违反已知合法形态分流；ordinary额外未知字段不据此判拒绝。',
'PRECHECK-CONFIRM':'检查挂起时原配置确认/普通多选确认；仍发送捕获版本、绑定ID、保留新编辑、callback0。',
'PRECHECK-UNDO':'实际undo后仍发送已捕获版本、pending退役且dirty；不以编辑token代替文档身份。',
'PRECHECK-REDO':'实际redo后仍发送已捕获版本、pending退役且dirty；原历史状态保持。',
'CREATE-SCALAR':'非空String ACK clean、同ID绑定、下一次update；copy正常采纳及采纳中意外身份变化有保护性见证。',
'INFLIGHT-CREATE-CONFIRM':'在途原确认、普通多选及manifest/register/publish查询能力失败交错；原ACK身份采纳，dirty/contentId/新根保留。',
'INFLIGHT-CREATE-UNDO':'实际undo后identity_only；下一次真实保存update同ID。',
'INFLIGHT-CREATE-STYLE-EDIT':'样式编辑后identity_only，未覆新root/contentId，下一次update。',
'UNSENT-CREATE':'重复名、precheck reject、target-invalid和重复markSent：不发保存HTTP、无pending/unknown泄漏。',
'UNKNOWN-CREATE':'真实request seam reject后pending→unknown、无成功callback，第二create不发送；独立unknown负控有效。',
'DEFINITE-FAILURE-CREATE':'Store对已明确definitely_not_written证据的结算注入后可重试；不代表后端提供此判断。',
'UNSENT-UPDATE':'重复名与三故障分支不发update，pending/unknown保持正确。',
'UNKNOWN-UPDATE':'transport unknown保留，另一次成功及失活后legacy重入/目录变更均不洗账。',
'DEFINITE-FAILURE-UPDATE':'Store明确未写入结算后允许独立重试；外部判断来源未在真实服务器验证。',
'CREATE-MISSING-ID':'null/空串/Number/Array/{id}全拒绝，不猜ID、不callback，完整token入unknown并阻重复create。',
'PRECHECK-TARGET':'TARGET A→B→A撤发送；同tuple整体替换保护、真实加载失活均通过；另scope新保存隔离见B03。',
'INFLIGHT-TARGET':'旧ACK退役/归档不应用；真实加载后的普通组件查询允许；B新保存隔离缺口见UNKNOWN-SCOPE。',
'PRECHECK-OPTTYPE':'copy→原值同步ABA撤发送、原未发token退役；另copy scope独立保存缺口归B03。',
'INFLIGHT-OPTTYPE':'copy→原值后旧ACK不应用，pending清空；另copy scope缺口归B03。',
'PRECHECK-IDENTITY':'UID/OID同步ABA、实际setUser、clear、同值createInit均阻止旧发送。',
'INFLIGHT-IDENTITY':'UID/OID ABA、setUser、clear及clear后cleanup抛错均阻旧应用；跨身份新保存缺口归B03。',
'PRECHECK-UNMOUNT':'实际invalidate后未发送token仍可退役；无HTTP/成功callback。',
'INFLIGHT-UNMOUNT':'失活后确定ACK按原token退役，不先伪造unknown、不应用当前画布。',
'UPDATE-OVERLAP-ORDERS':'同scope真正两update按1→2/2→1都保持dirty/orderUncertain、callback0；第三独立保存可clean。',
'UNKNOWN-LATE-ACK':'已unknown token迟到ACK不走普通pending成功、不清unknown；后成功与重入保护由UNKNOWN-UPDATE/SCOPE交叉见证。',
'TOKEN-REPLAY':'伪造seq/epoch/digest/applicationGeneration均拒绝且真实pending不变；重复markSent/settle无业务变化，独立token-boundaries-r001.json补齐。',
'UNKNOWN-SCOPE':'原同来源unknown/pid变更/在途重入保护通过；独立5轴另一scope保存受旧saveOverlap及旧target影响，B03阻断。',
'LOCAL-THROW':'Error型现有轨迹通过；独立managed/legacy×同步/异步×string/response对象/timeout文案12轨迹用户提示均0，B02阻断。',
'SAVE-COMPATIBILITY':'两wrapper×managed/legacy×create/update×clean/edit/none/unknown/precheck共40组独立补测通过；返回值、早返回与callback规则正确。',
'TOOLBAR-CALLER-EFFECTS':'两真实SFC saveResource AST的20发布轨迹、普通保存/mobile/启动前卸载与lease时钟通过；全SFC UI未挂载。',
'SHARED-FLOW-USED':'实际两wrapper复用同一检查/HTTP实例；结构与兼容正确，但CR04/06前置行为仍有B03，不能宣称共享流程完整验收。',
'QUALITY-EXTENSION':'原52完整前缀、53到达、ID/顺序/替换拒绝、child非零、未知import、cleanup故障、40旧owner+7shape+9演进负控均独立复验。'}
fail={'S048-CONFIRM-MANAGED-REJECT':'S048-VR-B01','S048-UNKNOWN-SCOPE':'S048-VR-B03','S048-LOCAL-THROW':'S048-VR-B02'}
for c,r in zip(cases,run['results']):
 assert c['id']==r['id'];key=c['id'].removeprefix('S048-');verdict='FAIL' if c['id'] in fail else 'PARTIAL' if key=='SHARED-FLOW-USED' else 'PASS'
 rows.append({'id':c['id'],'cr_ids':c['cr_ids'],'oracle':c['oracle'],'verdict':verdict,'existing_witness_verdict':r['verdict'],'existing_subtraces':[{'label':x.get('label',x.get('kind')),'verdict':'PASS_AS_EXECUTED'}for x in r['observations']['subtraces']],'independent_reason':notes[key],'blocking_finding_ids':[fail[c['id']]]if c['id']in fail else ['S048-VR-B03']if key=='SHARED-FLOW-USED'else [],'evidence_ref':'suite-r001/53-tests_quality_s048-lifecycle-save_check.mjs.stdout'})
findings=[
{'id':'S048-VR-B01','priority':'P1','blocking':True,'cr_ids':['CR-03'],'case_ids':['S048-CONFIRM-MANAGED-REJECT'],'title':'普通形态分流在确认已知合法前放行非法配置','source':'core/core-frontend/src/custom-component/filter-copy/query-single-select-session.ts','line':247,'additional_source':'core/core-frontend/src/custom-component/v-query/QueryConditionConfiguration.vue:1633','trigger':'原受管会话原按钮确认：合法fixture加第二条件并设置未知字符串displayType、数值displayType或字符串deType','observation':'三个已知类型非法轨迹dialog=false、原组件写入非法displayType/deType、reRenderAll/queryData各一次、错误提示0、phase=unmanaged；两ordinary额外字段观察不计阻断','contract':'design-r002:29明确普通形态须已知；displayType/deType非法不属于已知普通形态。:31的未知字段拒绝只约束managed_candidate，ordinary未知额外键的intake/BDD投影不得扩权','repair':'在退出能力前核实每条件displayType/deType等公共形态类型；ordinary额外字段不套窄carrier白名单。保持合法日期、多选、多条件/清空首次确认，不缩原支持','evidence':'independent-counterexamples-r001.json'},
{'id':'S048-VR-B02','priority':'P2','blocking':True,'cr_ids':['CR-06','CR-14'],'case_ids':['S048-LOCAL-THROW'],'title':'本地异常仅因外形像Axios错误而被吞掉用户提示','source':'core/core-frontend/src/utils/canvasUtils.ts','line':909,'additional_source':'core/core-frontend/src/utils/canvasUtils.ts:1123','trigger':'remote success后callback同步throw或异步reject string、带response本地对象、含timeout of文案的本地Error；managed/legacy四路径','observation':'12轨迹remote=success/local=error/console固定记录一次/pending已退役，但ElMessage次数全部0；没有执行Axios','contract':'design-r002要求terminal+ElMessage/脱敏console一次可观察报告；validation-intake明确本地字符串throw不能无依据当Axios已显示','repair':'依据阶段或可验证报告来源处理去重；本地错误不得仅由string/response/message外形断定已报。保持远端success、不二次settle、不产生unhandled rejection','evidence':'independent-counterexamples-r001.json'},
{'id':'S048-VR-B03','priority':'P2','blocking':True,'cr_ids':['CR-04','CR-06','CR-14'],'case_ids':['S048-UNKNOWN-SCOPE','S048-SHARED-FLOW-USED'],'title':'跨scope的新保存继承旧在途请求的重叠及目标状态','source':'core/core-frontend/src/custom-component/filter-copy/query-single-select-session.ts','line':679,'additional_source':'core/core-frontend/src/custom-component/filter-copy/query-single-select-session.ts:822','trigger':'A create实际在途；分别切UID、OID、type、resource ID或copy optType后B独立save明确成功；A仍在途','observation':'五轴均请求2次且B成功，但callbackB=0、dirty/orderUncertain=true；UID/OID/type/copy为identity_only，resource update为none。B hasUnsettledSaveInScope=false仍被全局saveOverlap拒clean','contract':'design-r002及validation-intake明确另一document/身份不继承旧busy/脏状态/overlap；同scope真正重叠仍应保守','repair':'按当前真实document/application身份和稳定scope隔离overlap、target与dirty状态；原token仍保留可退役/归档。不得以清空pending/unknown/global dirty规避；保留同scope两ACK顺序及第三独立保存保护','evidence':'cross-scope-observations-r001.json'}]
cr=[]
for cid in ['CR-01','CR-02','CR-03','CR-04','CR-06','CR-14']:
 fs=[f['id']for f in findings if cid in f['cr_ids']];cr.append({'id':cid,'verdict':'FAIL'if fs else'PASS_BOUNDED_MODULE_LAYER','blocking_findings':fs,'closed_by_validator':False})
doc={'schema_version':'s048_independent_validation_decisions_v1','reviewer':'/root/s048_validator','reviewed_at':now,'snapshot':'SP007-S048-CANDIDATE-r002-CLOSEOUT-r001','as_of_state':'S048候选待独立验收；完整Goal active，S047独立处置4/24；本报告不晋升状态','verdict':'NEEDS_REPAIR','independent':True,'frozen_case_count':39,'existing_witness_green':39,'case_decision_counts':dict(collections.Counter(x['verdict']for x in rows)),'cases':rows,'findings':findings,'cr_decisions':cr,'claim_ceiling':'真实Vue/Pinia、原SFC按钮片段/函数AST与实际API wrapper到request seam的独立有界证据；不代表完整浏览器/持久化/真实权限或Goal终态','qac_contributions':{'QAC-02':'CR01/02有界通过；合法普通形态通过，但非法分流B01使整体未通过','QAC-03':'结算/失活/unknown主轨迹有独立证据，B03未解决；保存离开重开仍属S053','QAC-06':'保存检查/HTTP共享真实使用；B02/B03未满足，重建/粘贴及异步其他责任待S049/S050','QAC-08':'53默认入口、40旧owner/7shape、负控/来源/cleanup新增独立贡献；测试遗漏3反例、历史RED分类需谨慎；不是完整Goal QAC08最终关闭'},'future_gate_verdict':None,'closed_cr_ids':[]}
(v/'case-decisions-r001.json').write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
# 阅读清单区分语义阅读、字节验证和实际执行，不把2511文件哈希当全仓语义审查。
m=read(v/'read-manifest-r001.json');entries={x['path']:x for x in m['entries']}
def add(file,level,reason):
 f=pathlib.Path(file);rel=str(f.relative_to(root))if f.is_absolute()else str(f)
 if not f.is_absolute():f=root/f
 if f.is_file():entries[rel]={'path':rel,'sha256':sha(f),'read_state':level,'reason':reason}
for x in list(entries):add(x,'semantic_read','任务卡required read set；按受影响语义完整审查')
for r in read(p/'builder-output/candidate-files-final-r001.json')['records']:
 add(r['path'],'affected_regions_and_full_diff_semantic_read','实际24路径全部diff；新harness/check/activation完整阅读，其他源码沿真实影响链')
 if r['before_sha256']:add(r['baseline'],'baseline_bytes_and_diff_review','写前原字节用于重构完整diff')
for r in read(p/'closeout-snapshot-r001/manifest.json')['root_faces']:
 add(r['path'],'affected_state_semantic_read_and_sha_verified','当前Dashboard/BDD/closeout与冻结候选逐SHA相同');add(r['snapshot_path'],'snapshot_bytes_verified','最终现态比较，非未来结果绑定')
extra=['source-trace-r002.json','implementation-clarification-r001.md','red-evidence-r002.json','closeout-language-r001.json','baseline-final-r001/focused-session-types-r001.json','baseline-final-r001/ts-check-result-r001.json','baseline-final-r001/ts-check-allowjs-result-r001.json','baseline-final-r001/ts-check.stdout-stderr','baseline-final-r001/ts-check-allowjs.stdout-stderr','builder-output/formal-baseline-r002.json','builder-output/formal-baseline-r003.json','builder-output/formal-baseline-r004.json','builder-output/focused-production-types-final-r001.json','builder-output/candidate-integrity-final-r001.json']
for f in extra:add(p/f,'semantic_read_or_diagnostic_review','来源/历史RED分类/生产类型限制')
for f in ['core/core-frontend/src/api/visualization/dataVisualization.ts','core/core-frontend/src/config/axios/service.ts','core/core-frontend/src/config/axios/index.ts','core/core-frontend/tests/quality/harness-scope.mjs','core/core-frontend/src/components/data-visualization/canvas/CanvasCore.vue','core/core-frontend/src/views/chart/components/editor/editor-senior/Senior.vue','core/core-frontend/src/views/chart/components/editor/index.vue','core/core-frontend/src/views/dashboard/index.vue']:
 add(f,'affected_regions_semantic_read','真实调用方/接线/请求边界/cleanup')
feature=root/'Dashboard/Artifacts/DT_DM-478391\u00a0【2026年8月】仪表盘-功能优化合集/S02-F01'
for name in ['QuerySingleSelectDesignCarrierLifecycleDesign-r004.md','QuerySingleSelectSavedCanvasOwnerImplementationContract-r003.json','QuerySingleSelectSavedCanvasOwnerCases-r004.json','QuerySingleSelectCarrierFixtures-r001.json']:
 add(feature/name,'contract_or_fixture_semantic_review','原oracle/40case/精确依赖锁/fixture来源；完整字节独立运行读取')
for r in read(p/'builder-output/artifact-inventory-final-r001.json')['files']:
 if r['path'] not in entries:add(r['path'],'sha_bytes_verified_only','552项Builder交付字节核对；非每份日志逐字语义复审')
archive=read(p/'builder-output/candidate-package-r002.json');m.update({'reviewed_at':now,'verdict':'full_baseline_review_completed_with_findings','entries':list(entries.values()),'archive_byte_inventory':{'path':'../builder-output/candidate-package-r002.json','file_count':2511,'all_workspace_archive_manifest_sha_equal':True,'semantic_review_of_all_2511_files':False},'executed_surfaces':[{'path':str(f.relative_to(root)),'sha256':sha(f)}for f in sorted((v/'suite-r001').glob('*.stdout'))],'expansion_completed':['24路径实际原件/候选重构完整4659行diff相等','2511归档独立解包逐SHA对当前工作区与manifest','53默认入口、39案/89顶层子轨迹、40旧owner/7shape及演进9类负控','4独立内存定向破坏','40组独立公开保存兼容矩阵','12本地异常、3公共形态类型非法确认、2ordinary额外字段非阻断观察、5跨scope独立反例','生产75输入聚焦类型、标准类型失败基线、12文件lint','9实际Dashboard/BDD/closeout快照SHA与后续绑定规则'],'limits':['未将全部2511文件视为语义全仓审查','浏览器/真实持久化/权限/数据库未执行，S053和原延期保持']})
(v/'read-manifest-r001.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'reviewed_at':now,'cases':doc['case_decision_counts'],'findings':[x['id']for x in findings],'read_entries':len(entries)},ensure_ascii=False))
