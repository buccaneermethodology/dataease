from pathlib import Path
import json,hashlib,datetime,subprocess,collections
ROOT=Path('/Users/xiaomei/Documents/projects/dataease');S=ROOT/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052';O=S/'pre-review-output-r002';P=str(S.relative_to(ROOT));load=lambda p:json.loads(p.read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();dump=lambda p,x:p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n');now=datetime.datetime.now(datetime.timezone.utc).isoformat()
commands=[['python3','.codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py','validate',P+'/pre-review-package-r002/card.json','--repo','.','--expected-card-sha256','a9f32f6b39478f60ae9b25cc00de3e73d4ee3656553c201efb52334ebc7e6539'],['python3','.codex/skills/sge-governed-checkpoints/scripts/workflow_entry.py','check','--bundle',P+'/pre-review-package-r002','--repo',str(ROOT)]];pre=[]
for cmd in commands:
 q=subprocess.run(cmd,cwd=ROOT,text=True,capture_output=True,timeout=30);pre.append({'argv':cmd,'exit':q.returncode,'stdout':q.stdout.strip(),'stderr':q.stderr.strip()})
 if q.returncode:raise RuntimeError('INPUT_DRIFT')
card=load(S/'pre-review-package-r002/card.json');refs={}
def collect(v):
 if isinstance(v,dict):
  if isinstance(v.get('path'),str) and 'sha256' in v:refs[v['path']]=v['sha256']
  for x in v.values():collect(x)
 elif isinstance(v,list):
  for x in v:collect(x)
collect(card);bound=[]
for path,expect in refs.items():
 actual=sha(ROOT/path);bound.append({'path':path,'expected_sha256':expect,'actual_sha256':actual,'matches':actual==expect})
 if actual!=expect:raise RuntimeError('SOURCE_DRIFT:'+path)
canonical='a9f32f6b39478f60ae9b25cc00de3e73d4ee3656553c201efb52334ebc7e6539';raw=sha(S/'pre-review-package-r002/card.json')
additional=[]
for name in ['e2e-listener-observation-r001.json','e2e-process-identity-observation-r001.json','design-output-r002/validate_design_inputs.py']:
 p=S/name;additional.append({'path':str(p.relative_to(ROOT)),'sha256':sha(p),'role':'read_only_additional_evidence_not_card_authority'})
dump(O/'input-manifest-r002.json',{'schema_version':'s052_round2_independent_input_manifest_v1','at':now,'canonical_card_digest':canonical,'canonical_digest_method':'lane_task_card validator canonical serialization','raw_card_sha256':raw,'prechecks':pre,'bound_inputs':bound,'additional_read_only_refs':additional,'all_bound_inputs_match':True,'round':2,'budget':3,'scope':'新工具路线完整影响面+原业务Delta，旧180与已落盘探针按摘要复用；未重跑旧733/服务/浏览器'})
audit=load(O/'replan-audit-r002.json');c=load(S/'cases-r003.json');risks=load(S/'residual-risks-r001.json')['risks'];scenarios=load(S/'design-output-r003/business-scenarios-r003.json')['scenarios'];spikes=[t for t in c['planned_tests'] if t['project']=='framework_service_spike'];findings=[]
findings.append({'id':'S052-PR2-B01','blocking':True,'priority':'P1','taxonomy':['S2','S4','S5','L2','L5'],'title':'新wire schema与实际DataEase载荷之间缺少冻结的标准化合同','source_refs':[{'path':P+'/design-r003.md','line':117},{'path':P+'/design-output-r003/reusable-fixtures-r003.json','pointer':'/fixtures/[case_id=S052-EVIDENCE/symbolic-csv/valid/normal]/files/events.json'},{'path':P+'/design-output-r002/validate_design_inputs.py','line_start':49,'line_end':55}],'observation':'新valid事件要求顶层schema_version/resource_id/save_load_pairs、wire.request_id、query.request.resourceId和marks.resource_id。历史真实SymbolicFreshUi及RuntimeMapStable事件保留HTTP/code/request/body，但没有上述顶层/关联字段，真实query也没有resourceId。r002构造自检直接将这些新字段当正确性依据，r003保留原字节而未定义原始wire→标准业务输入的来源/映射/错误政策。','impact':'Builder只能拒绝实际好证据，或自行设计normalizer并合成身份/配对，偏离先冻结oracle的要求。标准Playwright不会自动生成这些DataEase字段；换框架不能解决输入边界。','required_repair':'在Design冻结最小业务标准化边界，或让小checker直接消费真实原shape；明确原始wire/request对象sequence、resource归属、save/load配对及marks的来源，不把事后构造的request_id/resourceId当网络原字段。给一份实际shape正控和错资源/错顺序/缺响应等反控的稳定输入/预期及SHA。可用纯数据函数，不造通用schema平台，也不放松HTTP/code/聚合/树/配对要求。','new_in_round2_reason':'r001未含r002标准化fixture；这批shape和r003复用职责在首轮后新生成，首轮不可能核到当前边界。','scope_impact':'阻断CSV业务实现及接线/全量业务验收；不阻断不读取业务wire的依赖/标准框架能力spike。','confirmation_refs':[P+'/pre-review-output-r002/wire-shape-delta-r002.json'],'original_obligations_closed':False})
findings.append({'id':'S052-PR2-B02','blocking':True,'priority':'P1','taxonomy':['S1','S2','S4','L1','L2','L5'],'title':'纯业务表仍混入未获原场景支持的clipboard前置和互相冲突的重开值','source_refs':[{'path':P+'/design-output-r003/business-scenarios-r003.json','pointer':'/scenarios/[scenario_id=OBS-ROLE-PERMISSION-CONTROLS]/expected/role_cases'},{'path':P+'/design-output-r003/build_replan_artifacts.py','line_start':11,'line_end':44}],'observation':{'role_controls':'6个role_cases固定clipboard_tree=500和target_tree=200。原observe-role-permission-controls-r001.js从reload/初始unknown直接切aggregate/单角色，整个入口没有copy/paste；原保护是reason、按钮、角色隔离、deny优先和0 query。当前未声明任何建立500剪贴板的新前置或原意依据。这个原controls合同不能由inflight场景的预复制500前置替代。','reopen_conflicts':audit['generic_reopen_conflicts_restore'],'reopen_detail':'上述5个非保存场景顶层reopened_threshold=500，同时expected.restore(d)_threshold=200；角色/空目标/field/history/repeated均仍可被一个读取全表的Builder解释成相反恢复目标。r003没有声明顶层字段仅为非规范provenance；该文件被定义为runtime业务fixture。'},'impact':'Builder需要自行决定是否新增复制动作和哪个恢复值为oracle；虽然41方向已纠正，这些剩余字段仍可让框架稳定执行错误预期。','required_repair':'剔除或明确标为非规范provenance的通用字段，给每案唯一动作前置/复制/保存/恢复语义；controls保留原无复制路线及相应clipboard未声明/实际baseline政策，若确需新增前置须独立说明来源与影响，不借用inflight合同。技术ID映射可替换，业务200/500和原角色判断不可自行变化。','new_in_round2_reason':'有争议字段在首轮后r002首次生成，r003将其从adapter环境提升为产品业务表；属于新输入Delta，并非首轮遗漏既有读域。','scope_impact':'阻断受影响产品spec/helper业务oracle实施及全量业务准入；不影响标准依赖/webServer toy spike。','confirmation_refs':[P+'/pre-review-output-r002/replan-audit-r002.json'],'original_obligations_closed':False})
findings.append({'id':'S052-PR2-N01','blocking':False,'priority':'P2','taxonomy':['S3','S4','L0','L2'],'title':'旁置元数据与env源码已补足部分Unknown，后续现态引用应吸收但不得改写旧快照','source_refs':[{'path':P+'/root-dependency-addendum-r001.json'},{'path':P+'/residual-risks-r001.json','pointer':'/risks/[risk_id=R-DEPENDENCIES or R-ENV-MERGE]'}],'observation':'旧选型/风险产出时精确release与env merge Unknown成立；当前registry明确候选@playwright/test1.65.1→playwright/core1.65.1、pngjs7.0.0，元数据license/engines/integrity/unpackedSize已可读。固定v1.65.1 webServer源码明确合并process.env与options.env，所以白名单对象不能删除父变量。','required_repair':'后续执行包和当前风险说明引用addendum，选择固定候选并将env合并列为已知行为；继续保留安装、release归档LICENSE/NOTICE、Chromium/平台和本地capability验证未完成。不得回写r003冻结历史或把静态确认当实测。','new_in_round2_reason':'用户换路线后的新增只读元数据与锁版源码旁置证据，首轮不存在。','scope_impact':'非阻断现态吸收；元数据不是安装授权，env最小化原must-have不因此关闭。','original_obligations_closed':False})
# 唯一下一实施切片：选定版本依赖布置和标准webServer有限capability测量，不含业务checker/POM/E2E。
safe={'schema_version':'s052_round2_safe_next_slice_v1','slice_id':'S052-DEPENDENCY-AND-WEBSERVER-SPIKE-v1','reviewer':'/root/s052_pre_review','readiness':'eligible_for_separate_matching_admission_only','not_an_execution_admission':True,'whole_session_builder_allowed':False,'canonical_card_digest':canonical,'fixed_candidates':{'@playwright/test':'1.65.1','playwright':'1.65.1 (transitive exact)','playwright-core':'1.65.1 (transitive exact)','pngjs':'7.0.0'},'direct_dependencies_only':['@playwright/test','pngjs'],'scope':'布置独立private测试依赖，核release/lock/LICENSE/NOTICE/browser；用标准Playwright webServer运行本轮10个bounded toy capability observations，形成覆盖/缺口事实。','write_scope_proposal':['core/core-frontend/tests/quality/s052-tooling/package.json','core/core-frontend/tests/quality/s052-tooling/npm-shrinkwrap.json','core/core-frontend/tests/quality/s052-tooling/playwright.config.mjs','core/core-frontend/tests/quality/s052-tooling/specs/webserver-capability.spec.mjs','core/core-frontend/tests/quality/s052-tooling/fixtures/capability-http-server.mjs','Builder任务卡明确的新output/evidence目录；私密browser/cache路径须由准入明确授权'],'excluded':['生产package/锁/源码','旧58 runner/inventory指纹','DataEase POM/56业务spec','PNG比较小函数/CSV checker/normalizer','真实JAR、数据库或既有7070/8100/8110服务','新的manager/PGID扫描/nonce平台或任意命令CLI','任何冻结design/cases/旧RED/报告/Progress/台账修改'],'prerequisites':['root为该唯一切片创建/验证匹配execution_admission，明确安装、browser下载、写域、网络/缓存目标；本review不签发也不执行','使用当前两份精确registry记录及integrity核包；生成标准shrinkwrap而非手填依赖闭包，读取实际归档LICENSE/NOTICE；缺来源/不匹配明确失败','通过本包已安装本地CLI准备Chromium，记录框架/浏览器版本、来源/digest与实际平台；不使用浮动latest/npx自动获取，不启动安装器privileged容器','只用新自有0700根/有限toy HTTP进程/独立sentinel，避开现有监听端口；不读业务配置或真实env值','全新报告/输出路径，workers1/retries0/forbidOnly；标准Playwright CLI/reporter/trace，不造第二runner/result协议'],'frozen_case_source':{'path':P+'/cases-r003.json','case_prefix':'S052-WEBSERVER-SPIKE/','count':10},'spike_inputs_and_criteria':spikes,'observation_policy':{'known_assertions':'ready_and_expected_shutdown应标准run0且server停止/sentinel活；before-ready7应标准run非零；403 wrong identity不可被业务preflight接受；reuse=false已有owned sentinel端口应拒绝且不得停止sentinel；env仅给哨兵key，现锁版源码预期合并继承，不能宣称env对象替换。','capability_unknown':'after-ready7/raw application exit、lease归因、TERM→KILL、自然leader0/7同组子孙、parent-error/group-unknown先收标准run退出/日志和有限PID/PGID事实。可得覆盖或缺口；未知必须Unknown，不能把观察报告=CR22修复。','unknown_is_not_a_green':'spike测试本身收齐数据可以成功；capability满足与否独立记录。标准run0而应用exit7未被察觉必须明确gap，不能变成业务成功；不生成自研通用classification平台。','process_safety':'toy server及每个descendant自身最长4s，所有待测流程有标准有限timeout；原声明globalTimeout500ms/grace150ms保留。记录的仅为本次spawn PID/PGID，sentinel在独立session。不可观察/身份漂移不扫描或向外部PID发信号；等待自限进程结束并读回。cleanup失败单列标准失败/附件，不重复造完整回收器。'},'exit_boundary':'这里只验证标准框架及测量原must-have缺口；不得向自然7应用成功、group_empty或最小env原约束放宽。','completion_for_slice':['精确包/锁/许可/引擎/浏览器读回，或具体安装/平台阻断','10个稳定case均有未裁剪的标准命令/退出/报告/附件与观察层；缺依赖/子失败不skip补绿','owned toy/sentinel/临时目录全部回读清理，未知与错误如实保留','给R-APPLICATION-EXIT/R-GROUP-CLEANUP/R-ENV-MERGE提供锁版源码+实测覆盖或缺口，不关闭原CR','独立Validation审本slice；依据结果只提出必要极小preflight/结果补充，未获后续准入不实施manager或产品测试'],'later_gates':['B01 wire标准化与B02业务oracle修正后同一工件第3/3轮只核新finding修复/明确rebaseline','PNG strict/代表损坏须在真实锁版库+小函数下GREEN，视觉不能代strict','CSV小函数及两模式同bytes按明确原shape/normalizer合同验证','56产品链须实际owned fixture/app/account/数据和恢复授权，不能用Context/storageState或已有端口替代','所有Session/CR/Goal终态仍需原独立Validation/最终状态/Stop Gate']}
dump(O/'safe-next-slice-r002.json',safe)
risk_review=[]
for r in risks:risk_review.append({'risk_id':r['risk_id'],'category':r['category'],'classification_verdict':'合理，保留原must-have与依赖/非目标区分','current_addendum':'候选元数据已补，安装/浏览器/NOTICE未证' if r['risk_id']=='R-DEPENDENCIES' else '选版源码已知env合并，运行净化仍待spike' if r['risk_id']=='R-ENV-MERGE' else '已有监听与CWD不足以证明S052独占/可写环境' if r['risk_id']=='R-E2E-FIXTURE' else '按原证据/Unknown及动作保留','blocking_for_current_safe_slice':False,'blocks_later_original_acceptance':r['category']=='original_must_have_unclosed' or r['risk_id']=='R-E2E-FIXTURE','original_obligation_closed':False})
dump(O/'risk-review-r002.json',{'schema_version':'s052_round2_risk_review_v1','risk_count':12,'category_counts':dict(collections.Counter(x['category'] for x in risk_review)),'risks':risk_review,'user_informed_not_accepted_deferral':True,'no_new_risk_platform_required':True})
verdict={'schema_version':'de_quality_s052_semantic_pre_review_findings_v2','session_id':'DE-EXEC-S052','task_id':card['card_id'],'reviewer':'/root/s052_pre_review','round':2,'round_budget':3,'mode':'full_baseline_new_tooling_impact_and_original_business_delta','at':now,'canonical_card_digest':canonical,'raw_card_sha256':raw,'design_freeze_validity':'FAIL','implementation_entry_readiness':'WEAK','overall_verdict':'BLOCKED_FOR_WHOLE_BUSINESS_PACKAGE','verdict_meaning_zh':'成熟工具路线成立，完整业务冻结仍有两处实质缺口；仅依赖布置+标准webServer capability spike可在另行匹配准入后安全实施，不准入全量S052。WEAK不是模糊conditional pass。','blocking_count':2,'nonblocking_count':1,'findings':findings,'safe_next_slice_ref':P+'/pre-review-output-r002/safe-next-slice-r002.json','first_round_disposition':[{'id':'S052-PR1-B01','status':'design_corrected','basis':'41原源方向与r003均吻合，20/21准确；未来GREEN未实施不据此重开设计问题'},{'id':'S052-PR1-B02','status':'design_corrected','basis':'region probe-only，copy/paste/save/candidate均0，实际采样不固定合成三标签'},{'id':'S052-PR1-B03','status':'design_corrected','basis':'CSV缺输入/坏JSON/schema2、证据拒绝1；39对normal/-O输入bytes一致'},{'id':'S052-PR1-B04','status':'route_rebased_partially_resolved_remaining_business_deltas','basis':'自研adapter/parser/manager派生退役有来源；具体输入/业务边界剩余见PR2-B01/B02，非要求未来GREEN已存在'},{'id':'S052-PR1-B05','status':'original_must_have_open_framework_spike_next','basis':'已明确group/自然exit/env未闭合且有安全spike；不把未实测等同规划失败或关闭原CR'},{'id':'S052-PR1-N01','status':'design_corrected','basis':'49当前counterpart/9历史未知明示'}],'checked_without_new_blocker':['用户成熟工具优先authority与最小职责分工；无改原24/11/7/DEV49/延期分母','299迁移不重不漏且顺序一致，13派生退役、25进程待覆盖合理，259计划不等于原259分母','Playwright真实Page/Locator/fixture/route/timeouts/reporter复用；不造通用observer/adapter/clock/scheduler/schema平台','三种业务证据层分开，56产品正链、86真实浏览器合成helper、78CSV离线、29PNG、10framework spike未冒充实际通过','private包+标准shrinkwrap适配当前ignore，mjs和两个直接测试依赖合理，不动生产依赖/旧58，不重复直接装pixelmatch','pngjs+Buffer strict与字节/视觉分离；alpha0/128-129/opaqueRGB/单级变化/尺寸/字节异像素同有明确反控；完整语法派生退役符合用户新指令','relative descriptor/session/operation规则去除100/1/1-2及假canvas常量；stock首次正确一批/合法置换最多两批、日期/顺序保留；field九案abort、numeric6761/5093、S2/picture/history/date等有来源','12风险2依赖/5must-have/5非阻断划分合理；登记不等于延期审批，S050范围外产品N01仍独立保留'],'not_checked':[{'scope':'实际包安装、归档完整性/NOTICE、Chromium/本地npm ci','reason':'本lane禁止安装/执行外部包；当前registry和锁版公开源码仅只读证据','effect':'作为safe slice前置/交付验证，不伪称已就绪'},{'scope':'Playwright/pngjs新UUT或webServer toy进程实际运行','reason':'尚未实施且本lane禁止启动服务；未来GREEN不是本预审前提','effect':'capability/strict/原CR仍open，可按唯一safe slice匹配准入推进'},{'scope':'真实DataEase56场景/DEV49/业务库/权限','reason':'当前环境归属、数据隔离、fixture恢复均未知；监听7070/8100/8110不授予使用权','effect':'产品层保持未运行，B01/B02修正与环境门满足前不能全量准入'},{'scope':'所有外部历史消费者及逐行复验180历史原件','reason':'旧180与既有独立观察按有效SHA复用；本轮完整核新路线影响与业务Delta，不重复无变化长矩阵','effect':'不新增所有外部消费者或历史全面等价声明'}],'same_class_residuals':['15特殊家族所有通用metadata须按实际动作/恢复状态逐项消歧，不只改五个reopened字段','离线fixture自检须对齐真实API shape，不能只自证新构造schema','helper反控不替代产品负例/持久化，所有错误传播在实际新UUT验证','after-ready应用exit、group与env原must-have保持待实证；必要补充只按spike缺口设计'],'repair_prediction':'业务作者集中修PR2-B01/B02，在同工件第3/3轮仅核这两项与必要影响，不重置预算；并行的标准依赖/capability spike在独立准入后可先提供真实成熟框架证据，但不关闭CR22。','scope_delta':'按用户新路线退役未通过的自研派生合同，不减少原业务分母；本review不批准新业务预期/延期/安装或发布','session_or_goal_closed':False}
dump(S/'pre-review-findings-r002.json',verdict)
report='''# S052 第2轮独立预审：路线成立，完整业务冻结仍未通过

**Design Freeze Validity=FAIL（完整设计冻结未通过）；Implementation Entry Readiness=WEAK（仅明确小切片可推进，完整业务入口未就绪）。** 本轮有2项阻断、1项非阻断现态说明。成熟工具优先路线符合用户指令；当前不能准入全量S052业务实现。唯一可安全先行的范围是独立依赖布置与标准webServer有限capability spike，须root另行验证匹配准入，不由本报告授权安装。

## 身份、证据和审查轮次

本reviewer仍为`/root/s052_pre_review`，未设计/实现被审包。原首轮与传输恢复保留，本轮是同一工件第2/3轮，新工具路线完整影响面重基线并复用未变原业务证据，不重置预算。card canonical digest为`a9f32f6b39478f60ae9b25cc00de3e73d4ee3656553c201efb52334ebc7e6539`；raw文件SHA另见[输入清单](pre-review-output-r002/input-manifest-r002.json)，二者不混称。交付前card/workflow/绑定原件再次通过，结构通过不代语义判断。

已读用户路线原文、技术处置、tool-selection/design/cases/source-trace/12风险及生成器、原业务Delta、当前registry与选版webServer源码补充。旧180原件SHA仍吻合，23旧观察、PNG/子孙反例按已落盘结果复用，没有重跑733。新增只读环境记录表明7070/8100/8110有监听，8110 CWD在另一任务目录；这不证明S052独占、版本、数据、账号、恢复或写入授权。未认领或停止服务，未读命令参数/配置/Token。

## 全量发现及影响

| 发现 | 证据与影响 | 当前处理边界 |
| --- | --- | --- |
| PR2-B01，P1阻断 | 新离线事件要求resource_id/save_load_pairs/schema_version、wire.request_id、query.resourceId；历史实际DataEase wire没有这些字段。r003保留新构造但未冻结原shape到标准输入的来源/配对/错误合同 | 阻断checker与业务接线；由Design冻结最小标准化边界或直接支持真实shape，不能让Builder补造身份/预期 |
| PR2-B02，P1阻断 | DEV controls六案要求clipboard_tree500，但原入口reload/unknown后直接切角色，没有copy/paste；另5个非保存场景顶层reopened500与expected恢复200冲突 | 阻断相关业务oracle；明确原前置、唯一恢复状态与哪些字段仅provenance，不借inflight预复制替换controls |
| PR2-N01，P2非阻断 | 旧规划产出时release/env Unknown合理，当前旁置registry已给精确候选且选版源码明确env合并 | 后续现态吸收addendum；不回写旧快照，不把元数据/源码提升为安装、NOTICE、浏览器或运行验证 |

两项新阻断的输入都在首轮后r002/r003生成：首轮没有这批标准化fixture与“pure business/runtime”表，因此不是换revision挪动旧finding或首轮可合理发现却拖到本轮的问题。具体pointer、影响、修复要求和原理见[全量发现](pre-review-findings-r002.json)。

[wire形态核查](pre-review-output-r002/wire-shape-delta-r002.json)只保留字段/布尔和来源摘要，没有复制凭据。真实wire有HTTP/code/request/body、chart id/tableId/type及save/load请求中的resource id；新增request_id/resource_id可以是本次采集的业务附件，但必须写清来源、关联顺序与标准化结果，不能伪装成HTTP原字段或从合成fixture自证。当前没有新checker可运行，本条是合同缺口，不是新工具运行后的行为失败。

[299/56独立核查](pre-review-output-r002/replan-audit-r002.json)定位5个恢复歧义家族：EMPTY-TARGET-NETWORK、FIELD-COMPATIBILITY、PASTE-HISTORY、REPEATED-PASTE、ROLE-INFLIGHT-PERMISSION。它们的通用reopened_threshold与各自实际restore含义没有分层。该问题不推翻已修正的41个missing-columns方向，也不要求改业务200/500预期。

## 首轮发现的处置

| 首轮项 | 本轮独立结论 |
| --- | --- |
| B01方向 | 41原源/业务表逐项吻合，20个200→500、21个500→200；设计层纠正成立，未来GREEN未运行不是再否定本纠正的理由 |
| B02 region | 可达probe-only、copy/paste/save/candidate均0，实际采样不固定合成三标签；设计层成立 |
| B03错误退出 | 小Python函数/CLI明确缺文件/坏JSON/schema2，证据拒绝1，成功0；39对normal/-O输入bytes完全相同 |
| B04输入/oracle | 成熟框架替换自研基础设施合理，101份复用纯PNG/CSV/wire可定位；当前业务边界剩余为本轮B01/B02，不能仅凭构造器自检关闭 |
| B05子孙/组 | 原must-have仍open，明确交锁版源码与有界spike；不把“风险已记”转为延期接受，也不要求预审前先有未来spike GREEN |
| N01快照接续 | 49有当前counterpart、9历史/未知明示，设计层说明已解决 |

## 成熟工具路线与299迁移

用户明确要求优先Playwright Test，只写DataEase特有操作、数据与业务判断。当前标准Page/Context、Locator/auto-wait、fixtures setup/teardown、route/events、timeout/workers/retries/report/trace职责确实留给框架；少量EditorPage/POM与业务fixture合理，不是将旧observer/adapter/clock/scheduler/结果schema换名。project专属pageerror断言、候选request关联、gate finally释放、恢复和业务完成屏障仍由项目承担，不能把可点击等同paste成功。

299条迁移顺序与旧299一致、不重复不漏，所有target_case_ids存在、原义务均未关闭。13条退役包括3个动态adapter/dispatcher专属case与10个原未通过自研PNG parser派生：palette/16bit/interlaced强制拒绝、duplicate IHDR/missing IDAT完整语法执法的normal/-O；这符合新用户路线，不应为凑旧数量重建parser。25条进程case全部保留pending_framework_gap指向spike，没有从CR22分母删除。

259个新计划恰为56真实DataEase产品正链、86真实Chromium合成页面helper合同、78离线CSV、29离线PNG和10框架服务spike。该259是合并/退役/新增后的规划数，绝非原259验收分母。PNG改JS后普通/-O映射为一个库case合理，原CR24 Python双模式继续保留。8条旧delivery转标准package/CLI/manifest/replay，取消从58硬增自研59入口的派生要求合理；旧58、argv/顺序/指纹和733/290等原分母未动。

## 原业务Delta与三层证据

56源引用SHA有效，每家族都有一个产品计划与一个合成页面helper反控。41方向已核；stock open/close/low/high、date deType1/groupType d/y_M_d/date_sub/desc、首次正确一批/合法置换最多两批保留；field九案逐reason、loading与abort、numeric原wire6761→5093、S2 page/simple/10/goPage2/300/不保存恢复bubble200、picture120×80、history undo200/redo500、静态日期从旧target复制给旧source/两次保存/仅语义恢复有具体数据。region不再把死代码当完整保存。

对business表递归核查未残留createdAt/revision/epoch/operationId固定键或canvas占位字节，改用同轮descriptor、实际baseline session、递增新operation和实际截图；stock helper校准排列与产品一/二批规则分离，region三标签仅helper fixture。它们回归原相对观察，而非要求固定clock100/epoch1。B02是剩余不准确的业务前置/状态元数据，仍需修正。

真实浏览器合成页面只能证明POM/断言对DOM或route输入敏感，不能在合成页重造DataEase业务再自证。真实产品56链另需owned非生产fixture instance、账号/数据源/资源和恢复授权。BrowserContext或storageState不提供后端数据隔离；缺环境必须setup失败/未运行，不能skip或换fake Page算产品通过。原6归档家族的私有owner/登录现场/恢复义务未升为已通过，S049有界保护、S053评估与S041–S046延期继续保持。

## PNG、CSV、webServer与依赖事实

PNG采用pngjs解码+Buffer strict而非感知容差；字节、严格RGBA和视觉截图三分正确。尺寸不同false、alpha0隐藏RGB、alpha128/129、RGB补255、单级AA、字节异像素同有具体反控，库错误须抛错而非equal=true。原8bit RGB/RGBA/filters0–4仍需锁版实际验证。用户允许完整PNG语法宽容性作第三方残余，故不要求自研CRC/chunk/filter/parser或保留一律拒绝更多合法格式。pixelmatch不直接重复引入合理；toHaveScreenshot即使threshold0也不能代严格RGBA。

CSV保留csv/Decimal/unittest小业务函数和thin CLI，无须为语言统一移植。HTTP/code/聚合/代表行/重复坐标/字段/完整tree/同resource save-load/marks/wireEnd、合法查询空结果vs零观察及固定PID/JAR/视觉true禁用方向合理，39对normal/-O同bytes已核；B01仍阻断它与真实wire的完整输入合同。未来必须在实际新UUT验证，不将构造器自检称GREEN。

当前精确候选@playwright/test1.65.1→playwright/core1.65.1与pngjs7.0.0元数据存在，license声明Apache-2.0/MIT、Node engines>=20/>=14.19，Node24满足声明；声明unpacked总19714218字节不含Chromium。没有包归档下载/完整性实校、完整NOTICE、安装、Chromium或平台运行证明。private独立包+标准shrinkwrap适配现ignore，mjs避免额外TS/类型依赖，两个直接devDependencies、不改生产依赖/全锁/全局ignore合理。标准lock生成与实际交付读回留给获准Builder，不要求在只读预审完成安装。

固定v1.65.1 webServerPlugin源码明确DEFAULT_ENV、process.env、options.env合并；白名单对象不删除父变量。onExit拒绝promise与启动race仅支持静态启动路径判断，不等于ready后失败已实证。进程launcher旧路径404/目录传输错误保留，不据缺文件推断功能不存在。采用标准webServer再实测before/after-ready7、预期stop/lease、TERM→KILL、同组子孙/sentinel/env/403/reuse/Unknown合理。只在证据表明必要时另设计最小固定preflight/直接结果补充，不能暗建完整manager。

## 12风险逐项判断

[风险复核表](pre-review-output-r002/risk-review-r002.json)保持2执行依赖、5原must-have未闭合、5非阻断残余。R-DEPENDENCIES当前已部分补元数据，R-E2E-FIXTURE仍缺独占与恢复；R-APPLICATION-EXIT、R-GROUP-CLEANUP、R-ENV-MERGE、R-STRICT-RGBA、R-CSV-EVIDENCE不能因登记或框架复用而关闭。父SIGKILL/逃逸组/OS崩溃、非典型PNG完整语法、视觉环境、helper→产品误用、report数据外带是原边界内残余，不据此无限加阻断或再造平台。用户允许知会风险不等于接受延期。原S050范围外产品N01与本轮N01元数据说明分别保留。

## 唯一安全下一切片

具体可供root另行匹配准入的唯一范围见[safe-next-slice](pre-review-output-r002/safe-next-slice-r002.json)：独立private包package/shrinkwrap、标准playwright.config、webserver-capability spec与一个有限toy HTTP fixture。固定候选1.65.1/7.0.0；不改生产依赖/旧58，不含POM/56产品spec、PNG小函数、CSV/normalizer、真实JAR/业务库或manager。包下载、browser与cache写域必须由匹配准入明确，不由本报告签准入。

输入直接绑定原10个S052-WEBSERVER-SPIKE稳定ID，使用新自有根与toy端口、workers1/retries0、标准报告，toy及descendant自身最长4秒、globalTimeout500ms/grace150ms按原输入保留，无关sentinel独立session。正常ready/预期关闭、before-ready7、reuse拒绝和403身份不符有明确判定；env合并现在有锁版静态预期。after-ready应用退出/lease归因/组清空的未知允许先测量，但必须分开“观察收齐”与“原must-have满足”，standard run0也不得抹去exit7未被捕获的缺口。不可观察/身份漂移保留Unknown，不扫描或终止外部PID。

该slice结束必须读回实际依赖/许可/browser、10案标准运行/有限进程清理与覆盖/缺口事实，并接受独立Validation。它不以B01/B02的业务输入为依赖，可以与作者修业务合同并行。若许可/安装/平台或有限进程安全前置不满足，应明确停在相应前置，不能偷偷转其它安装/服务路线。

## 未检查与后续预算

本轮没有安装、执行外部包代码、下载浏览器、启动toy/实际服务、数据库或真实E2E；没有声称本地capability/GREEN已存在。没有重新逐行人工复验180份未变历史或长733，按有效摘要复用首轮证据；未证明所有不可定位外部消费者不存在。新路线全部主要职责和迁移/风险面已检查，缺未来实测本身不作为当前新无限阻断。

作者修PR2-B01/B02后，在同工件第3/3轮集中核这两项及必要影响；revision/card/rebaseline不重置预算。safe slice另有匹配准入和独立Validation，不能以其标准报告绕过剩余业务冻结、PNG/CSV实际UUT、真实fixture/56产品链和最终原24/11/7/DEV49对账。三件交齐后本lane停写，不代修、不安装、不签准入、不更改Session/Goal状态。
'''
(S/'pre-review-r002.md').write_text(report)
files=[S/'pre-review-r002.md',S/'pre-review-findings-r002.json']+sorted(p for p in O.rglob('*') if p.is_file() and p.name!='index.json');idx={'schema_version':'s052_round2_pre_review_output_index_v1','at':now,'reviewer':'/root/s052_pre_review','round':2,'budget':3,'canonical_card_digest':canonical,'raw_card_sha256':raw,'design_freeze_validity':'FAIL','implementation_entry_readiness':'WEAK','blocking_count':2,'nonblocking_count':1,'safe_slice_ref':P+'/pre-review-output-r002/safe-next-slice-r002.json','not_an_execution_admission':True,'all_three_required_outputs_written':True,'files':[{'path':str(p.relative_to(ROOT)),'sha256':sha(p),'bytes':p.stat().st_size} for p in files],'stop_after_delivery':True}
assert len(findings)==3 and sum(x['blocking'] for x in findings)==2
json.loads((S/'pre-review-findings-r002.json').read_text());dump(O/'index.json',idx)
print(json.dumps({'written':['pre-review-r002.md','pre-review-findings-r002.json','pre-review-output-r002/index.json'],'design_freeze_validity':'FAIL','implementation_entry_readiness':'WEAK','blocking':2,'nonblocking':1,'safe_slice':'dependency+standard webServer capability spike only; separate matching admission required','index_sha256':sha(O/'index.json')},ensure_ascii=False))
