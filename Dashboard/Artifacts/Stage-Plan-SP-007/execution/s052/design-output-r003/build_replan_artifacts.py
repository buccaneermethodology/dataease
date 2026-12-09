"""仅生成选型/责任映射/风险等规划材料，不创建测试实现或安装依赖。"""
from pathlib import Path
import collections,copy,hashlib,json

ROOT=Path(__file__).resolve().parents[6];OUT=Path(__file__).parent;S052=OUT.parent
def clone(x):return copy.deepcopy(x)
def ref(p,role='provenance_only'):
 return {'path':str(p.relative_to(ROOT)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'serialization':'raw_bytes','role':role,'runtime_dependency':role=='runtime_fixture'}
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
oldfile=S052/'cases-r002.json';old=json.loads(oldfile.read_text());plans=json.loads((S052/'design-output-r002/scenario-fixtures-r002.json').read_text())['plans'];specs=json.loads((S052/'design-output-r002/fixture-specs-r002.json').read_text())['fixtures'];specby={x['case_id']:x for x in specs}
byplan={p['scenario_id']:p for p in plans}
business=[]
for p in plans:
 keep=['scenario_id','type','source_id','target_id','baseline_threshold','copied_threshold','candidate_threshold','reopened_threshold','axes','field_catalog','metadata_cases','initial_metadata','role_cases','stock_oracle','probe_fixture','numeric_observations','save_count','recovery_policy','expected','source_proofs','permissions_layer']
 b={k:clone(p[k]) for k in keep if k in p};b['source_ref']=clone(p['source_ref']);b['source_ref']['runtime_dependency']=False
 for k in ['exit','classification','execution_ok','failure_fingerprint','primary_error','cleanup_errors']:b['expected'].pop(k,None)
 # r002显式假Page/clock中的100/1/固定canvas字节不能成为产品E2E预期。
 def relative_observations(v):
  if isinstance(v,dict):
   if 'tree' in v and 'createdAt' in v and 'revision' in v:
    v.pop('createdAt');v.pop('revision');v['descriptor_identity_rule']='与本轮实际copy捕获的descriptor比较，不固定clock/revision常量'
   if 'session' in v:
    v.pop('session');v['session_rule']='本次动作前后同一session，使用实际baseline，不固定epoch=1'
   for key in ['canvas_bytes_base64','old_canvas_bytes_base64']:
    if key in v:v.pop(key);v['canvas_rule']='同轮实际before/after同一canvas区域Buffer严格相等，不使用合成占位字节'
   for x in list(v.values()):relative_observations(x)
  elif isinstance(v,list):
   for x in v:relative_observations(x)
 relative_observations(b)
 if p['scenario_id']=='OBS-REPEATED-PASTE':b['expected'].pop('operation_ids',None);b['expected']['operation_id_rule']='两次各自大于实际previous且彼此不同；不固定1/2'
 if p['scenario_id']=='OBS-STOCK-LINE-MISSING-COLUMNS':
  b['helper_calibration_fixture']=clone(p['stock_oracle'])
  b['stock_oracle']={k:clone(v) for k,v in p['stock_oracle'].items() if k in ['field_order_names','field_order_ids','max_drag_batches','xAxis_date']}
  b['stock_oracle']['calibration_rule']='首次即正确允许1批；首次是同4成员的置换才允许第2批；最终必须正确，禁止第3批'
  b['expected']['stock']=clone(b['stock_oracle'])
 if p['scenario_id']=='OBS-MAP-REGION-PROBE':
  b['helper_region_fixture']={k:clone(b['expected'][k]) for k in ['selectorHtml','dropdowns','treeLabels']}
  for k in ['selectorHtml','dropdowns','treeLabels']:b['expected'].pop(k)
  b['expected'].update(probe_only=True,region_sample_rule={'selectorHtml':'捕获非空实际selector HTML','dropdowns':'捕获可见dropdown列表','treeLabels':'捕获实际可见非空labels列表','literal_three_labels_or_html':'仅合成页面fixture，不当真实应用固定字面量'})
 b['historical_ids']=clone(p['ids']);b['initial_business_views']=clone(p['initial']['views']);b['playwright_spec_family']='missing-columns.spec.mjs' if 'MISSING-COLUMNS' in p['scenario_id'] else 'editor-flows.spec.mjs';b['product_test_required']=True
 b['binding_policy']='历史ID只作来源；实际E2E须显式owned fixture instance及ID/字段映射，不对原历史ID直接写；条件值/方向/轴顺序/语义不改'
 business.append(b)
dump(OUT/'business-scenarios-r003.json',{'schema_version':'s052_business_scenarios_v3','scenario_count':56,'missing_columns':41,'other':15,'source_plan_ref':ref(S052/'design-output-r002/scenario-fixtures-r002.json'),'scenarios':business,'removed_runtime_mechanisms':['Page adapter','action_effects dispatcher','clock/scheduler','custom observer runner/result protocol'],'note':'expected为业务oracle，未执行Playwright或产品；框架隔离不证明后端数据隔离'})

migrations=[];tests=[];reused_fixtures=[]
parser_derived={'unsupported_palette','depth16','interlaced','duplicate_IHDR','missing_IDAT'}
for index,c in enumerate(old['cases']):
 cid=c['case_id'];target=None;reason=None;disposition=None;layer=None;original='original_259' if index<259 else 'r002_added_40'
 if cid.startswith('OBS-'):
  positive=cid.endswith('/positive');disposition='retain_business_id' if positive else 'replace_input_mechanism';target='Playwright Test + DataEase Page Object + expect';layer='dataease_product_e2e' if positive else 'real_browser_synthetic_page_helper_contract'
  reason='保留56家族实际方向/数据/业务断言；标准spec参数化，不保留通用observer平台' if positive else '原fake Page反例退役；同业务ID改为真实Chromium合成DOM/route下的POM读取与断言反控，仅证明helper，不能当产品负例通过'
  oracle=clone(next(x['expected'] for x in business if x['scenario_id']==c['scenario_id']))
  tests.append({'case_id':cid,'cr_ids':c['cr_ids'],'qac_ids':c['qac_ids'],'scenario_id':c['scenario_id'],'project':layer,'test_name':cid,'fixture_source':{'path':'design-output-r003/business-scenarios-r003.json','scenario_id':c['scenario_id']},'business_oracle':oracle,'counterexample_semantics':None if positive else {'original_fingerprint':c['failure_fingerprint'],'rule':'真实page上的业务实际值单变异；明确expect拒绝，不使用fake Page/注入成功step','expected_test_outcome':'helper能读出实际错误值，业务断言拒绝；若被错误接受则本控制失败'},'status':'not_run','environment_gate':'owned DataEase fixture/app required; missing=>setup failure, no skip/mock promotion' if positive else 'installed compatible Chromium required; page.setContent/route fixture is synthetic, no DataEase product claim'})
 elif cid.startswith('S052-OBS-INPUT/'):
  name=cid.split('/')[1];layer='real_browser_synthetic_page_helper_contract'
  if name in ['unknown_scenario','missing_page_capability']:
   disposition='retire_self_built_derived_case';target='标准spec收集/Playwright真实Page';reason='不再提供动态场景dispatcher或Page adapter，原专属错误协议没有新UUT；原CR21显式fixture义务保留'
  elif name in ['missing_output','occupied_output','output_escape']:
   disposition='reuse_framework';target='testInfo.outputPath + 独立新run outputDir';reason='输出归属/目录由标准框架处理，旧wx通用结果协议退役；业务输入/历史证据只读检查保留，不能让输出覆盖原件'
  else:
   disposition='retain_business_preflight';target='DataEase fixture/environment preflight';reason='只校fixture文件/摘要、目标/字段绑定、origin与资源归属，缺失须标准setup非零，不造通用输入schema平台'
 elif cid.startswith('S052-OBS-RESOURCES/'):
  name=cid.split('/')[1];layer='real_browser_synthetic_page_helper_contract'
  if name=='unknown_adapter_import':disposition='retire_self_built_derived_case';target='标准Node/Playwright模块加载';reason='无通用adapter/unknown-mock-import后备；缺实际依赖直接标准加载失败，原fake import工程case退役'
  else:
   disposition='reuse_framework_with_business_assertion';target='Playwright fixture/route/timeout/report';reason='复用框架资源生命周期；仅保留候选request关联、pageerror显式失败、route gate finally释放与业务恢复；不维护自有cleanup registry'
 elif cid.startswith('S052-WATCH'):
  disposition='pending_framework_gap';target='锁定版本webServer源码核对/隔离spike，必要时极小preflight/退出记录';layer='framework_service_spike'
  reason='生命周期先交webServer；自然退出与expected stop/lease/私密身份原义务仍待证，不照搬完整manager/nonce平台。源码/实测证明覆盖后转交，否则记录must-have缺口并最小补充，不能当前标pass'
 elif cid.startswith('S052-PNG'):
  name=cid.split('/')[1];layer='offline_image_contract'
  if name in parser_derived:
   disposition='retire_self_built_derived_case';target='pngjs支持/解析政策，风险R-PNG-SYNTAX';reason='palette/16bit/interlaced强制拒绝与重复IHDR/缺IDAT完整语法执法是未通过自研parser设计派生；不为其重建parser。原尺寸/相等/坏输入失败义务保留，具体库行为锁版验证并登记风险'
  else:
   disposition='replace_decoder_keep_business_semantics';target='pngjs + Buffer.equals / Playwright expect';reason='保留同/异像素、尺寸、基本坏输入语义与合法RGB/RGBA/filter用例；删除手写PNG解析。旧compare/equality CLI结果协议改为标准测试失败/函数抛错，独立CLI无现存消费者不另造'
   f=specby[cid];reused_fixtures.append({'case_id':cid,'files':{k:clone(v) for k,v in f['files'].items() if k in ['before.png','after.png']},'absent_paths':clone(f['absent_paths']),'source_ref':ref(S052/'design-output-r002/fixture-specs-r002.json')})
   image_oracle={k:clone(v) for k,v in c['expected'].items() if k in ['same_dimensions','comparable','equal','different_pixels']}
   if cid.startswith('S052-PNG-ERROR/'):image_oracle={'read_or_decode_must_reject':True,'cannot_report_equal':True}
   tests.append({'case_id':cid,'cr_ids':c['cr_ids'],'qac_ids':c['qac_ids'],'project':layer,'test_name':cid,'fixture_id':cid,'oracle':image_oracle,'new_failure_semantics':'对有效图直接expect尺寸/RGBA相等；损坏输入expect解码抛错。负例的测试本身通过只表示正确拒绝，不改业务结果为相等','historical_protocol_not_carried':['custom result schema','mandatory compare_exit/gate_exit wrappers'],'python_modes':'not_applicable_JS_decoder','status':'not_run'})
 elif cid.startswith('S052-EVIDENCE/'):
  disposition='retain_business_contract';target='Python csv/Decimal业务函数 + unittest，必要时Playwright调用thin CLI';layer='offline_business_data'
  reason='保留原ID与normal/-O/HTTP/code/resource/CSV/树/save-load/hard-reload/合法零行，输入2/证据拒绝1；不写CSV parser，不将合成wire通过升级产品取数'
  f=specby[cid];reused_fixtures.append({'case_id':cid,'files':{k:clone(v) for k,v in f['files'].items() if k in ['events.json','fixture.csv','fixture.json']},'absent_paths':clone(f['absent_paths']),'source_ref':ref(S052/'design-output-r002/fixture-specs-r002.json')})
  evidence_oracle={k:clone(v) for k,v in c['expected'].items() if k in ['exit','classification','observed']}
  tests.append({'case_id':cid,'cr_ids':c['cr_ids'],'qac_ids':c['qac_ids'],'project':layer,'test_name':cid,'fixture_id':cid,'oracle':evidence_oracle,'command_kind':'python unittest / existing thin evidence-check CLI; ordinary and -O use same fixed bytes','status':'not_run'})
 elif cid.startswith('S052-DELIVERY/'):
  disposition='replace_with_standard_package_checks';target='独立private package/shrinkwrap + Playwright CLI + 既有replay';layer='dependency_delivery'
  reason='不强制从58增自研runner第59项；保留已有58/argv/指纹，S052用显式标准项目命令登记。缺依赖/子失败/缺fixture/摘要错/原树偷读仍非零，旧dispatcher专属换序机制不重建'
 elif cid.startswith('S052-STOCK/'):
  disposition='retain_business_contract';target='参数化Playwright Test业务断言';layer='real_browser_synthetic_page_helper_contract'
  reason='stock四指标、最多两批drag与日期逐值保护属于原独有业务，复用原数据/单变异；业务正链另在真实DataEase E2E执行，helper反控不替代产品'
 elif cid.startswith('S052-UNIQUE/'):
  disposition='retain_business_contract';target='Playwright Test + POM/expect';layer='real_browser_synthetic_page_helper_contract'
  reason='region失败/恢复、t-heatmap surface、numeric、picture、date、S2、history独有语义保留；换真实Page，不使用fake adapter，不自动产生产品通过'
 else:raise RuntimeError('UNMAPPED:'+cid)
 migrations.append({'old_case_id':cid,'old_set':original,'old_ref':{'path':str(oldfile.relative_to(ROOT)),'sha256':ref(oldfile)['sha256'],'serialization':'raw_bytes','pointer':'/cases/'+str(index)},'disposition':disposition,'responsibility':target,'evidence_layer':layer,'reason':reason,'original_cr_ids':c['cr_ids'],'original_qac_ids':c['qac_ids'],'current_validation_status':'not_run_or_not_applicable_derived_case','original_obligation_closed':False})
 if cid.startswith(('S052-OBS-INPUT/','S052-OBS-RESOURCES/','S052-STOCK/','S052-UNIQUE/')) and not disposition.startswith('retire'):
  tests.append({'case_id':cid,'project':layer,'test_name':cid,'previous_oracle':clone(c['expected']),'previous_oracle_role':'provenance_only_not_runtime_protocol; source business rule retained, framework-specific fields not normative','new_mechanism':target,'scope_limit':reason,'status':'not_run','result_protocol':'Playwright pass/failed/timedOut/interrupted及attachments；不继承自研execution_ok/classification/exit字段作为平台协议'})

image_controls=[
 ('bytes_vs_pixels',{'a_encoding':'RGB filter0','b_encoding':'RGB filter1','raster_rgba':[[1,2,3,255],[4,5,6,255]]},{'raw_bytes_equal':False,'decoded_rgba_equal':True}),
 ('transparent_RGB',{'a_rgba':[255,0,0,0],'b_rgba':[0,255,0,0]},{'decoded_rgba_equal':False,'visual_equivalence':'Unknown and not used for strict'}),
 ('partial_alpha',{'a_rgba':[20,30,40,128],'b_rgba':[20,30,40,129]},{'decoded_rgba_equal':False}),
 ('implicit_opaque_alpha',{'a_rgb':[20,30,40],'b_rgba':[20,30,40,255]},{'decoded_rgba_equal':True}),
 ('one_level_edge_AA',{'a_rgba':[100,100,100,255],'b_rgba':[101,101,101,255]},{'decoded_rgba_equal':False,'threshold_zero_not_proof_of_strict':True}),
 ('dimensions',{'a_size':[1,1],'b_size':[2,1],'same_first_pixel':True},{'same_dimensions':False,'decoded_rgba_equal':False,'different_pixels':None})]
for name,inputs,oracle in image_controls:
 tests.append({'case_id':'S052-LIB-IMAGE/'+name,'project':'offline_image_contract','input':inputs,'oracle':oracle,'construction':'用锁定pngjs编码；不写PNG parser/encoder','runtime_status':'not_run_dependency_missing','failure_rule':'strict path must follow decoded buffer oracle; visual matcher cannot substitute'})
spikes=[
 ('ready_and_expected_shutdown',{'server':'bounded Node/Python HTTP200','shutdown':'framework fixture teardown SIGTERM','sentinel':'unrelated session'},{'test_exit':0,'server_stopped':True,'sentinel_alive':True}),
 ('natural_seven_before_ready',{'server':'exit7 before listening'},{'test_exit':'nonzero','application_failure_not_success':True}),
 ('natural_seven_after_ready',{'server':'HTTP200 then exit7 after explicit barrier'},{'application_outcome':'failure','report_can_attribute_exit7':'must determine','gate':'if framework cannot expose/detect, record must-have gap; no false pass'}),
 ('lease_global_timeout',{'server':'ready, blocked test','global_timeout_ms':500},{'test_exit':'nonzero','classification_source':'standard timedOut/interrupted; application vs lease attribution must determine'}),
 ('TERM_then_KILL',{'server':'ignore TERM, self exit max4s','grace_ms':150},{'framework_sends_TERM_then_KILL':'must observe on selected release','only_own_group':True,'sentinel_alive':True}),
 ('natural_leader_descendant',{'server':'leader0/7 with same-group bounded descendant4s'},{'group_empty':'must observe, leader_reaped alone insufficient','gap_policy':'unknown/remains => original cleanup gap; no external scan/kill'}),
 ('env_inheritance',{'parent_extra_key':'S052_ENV_SENTINEL','webServer_env_keys':['PATH','LANG','TZ','TMPDIR']},{'child_extra_key_present':'measure; do not assume replacement','remedy_if_merged':'standard sanitized outer env/fixed preflight, not secret dump'}),
 ('ready403_wrong_identity',{'server':'HTTP403 wrong fixture nonce/JAR identity'},{'framework_ready_may_be_true':True,'business_preflight_accept':False}),
 ('existing_port',{'server':'unrelated owned sentinel listening','reuseExistingServer':False},{'framework_refuses_reuse':True,'unrelated_server_stays_alive':True}),
 ('parent_error_and_group_unknown',{'server':'bounded subprocess, test error; no trustworthy member observation'},{'cleanup_proof':'unknown until source/spike readback','cannot_claim_group_empty':True})]
for name,inputs,oracle in spikes:tests.append({'case_id':'S052-WEBSERVER-SPIKE/'+name,'project':'framework_service_spike','input':inputs,'required_observation':oracle,'status':'not_run_release_not_selected','purpose':'核成熟框架覆盖/缺口，不提前实现manager或把有待测量的结果写pass'})

# PNG已切为JS：旧normal/-O只保留来源映射，不重复执行相同JS图片case来凑数量。
merged_tests=[];seen_png={}
for t in tests:
 if t['case_id'].startswith('S052-PNG-ERROR/'):
  oldid=t['case_id'];newid='S052-PNG-LIB-ERROR/'+oldid.split('/')[1]
  if newid in seen_png:seen_png[newid]['source_case_ids'].append(oldid);continue
  t['case_id']=t['test_name']=t['fixture_id']=newid;t['source_case_ids']=[oldid];seen_png[newid]=t
 merged_tests.append(t)
tests=merged_tests
merged_fixtures=[];seen_fixtures={}
for f in reused_fixtures:
 if f['case_id'].startswith('S052-PNG-ERROR/'):f['case_id']='S052-PNG-LIB-ERROR/'+f['case_id'].split('/')[1]
 if f['case_id'] in seen_fixtures:
  assert f['files']==seen_fixtures[f['case_id']]['files'] and f['absent_paths']==seen_fixtures[f['case_id']]['absent_paths']
  continue
 seen_fixtures[f['case_id']]=f;merged_fixtures.append(f)
reused_fixtures=merged_fixtures
active_ids={t['case_id'] for t in tests}
for m in migrations:
 cid=m['old_case_id'];target='S052-PNG-LIB-ERROR/'+cid.split('/')[1] if cid.startswith('S052-PNG-ERROR/') and m['disposition']!='retire_self_built_derived_case' else cid
 m['target_case_ids']=[target] if target in active_ids else []
 if m['disposition']=='pending_framework_gap':m['target_spike_family']='S052-WEBSERVER-SPIKE/*'
 if not m['target_case_ids'] and m['disposition']=='replace_with_standard_package_checks':m['target_verification']='npm ci/local Playwright CLI/manifest/replay缺输入或子失败标准非零，实施验证记录到标准报告，不造动态dispatcher测试'

dump(OUT/'reusable-fixtures-r003.json',{'schema_version':'s052_reusable_business_fixtures_v3','fixtures':reused_fixtures,'note':'仅纯PNG/CSV/wire文件与明确缺失路径；不复制r002 fake Page settings/dispatcher/自研结果协议。实际维护运行从本包读，不打开旧MVP。'})
cases={'schema_version':'de_quality_s052_playwright_plan_v3','session_id':'DE-EXEC-S052','authority_ref':ref(S052/'tooling-steering-source-r001.md','authority'),'planning_not_accepted':True,'route_change':'Playwright Test + minimal DataEase POM/business fixtures/assertions; pngjs; webServer first','previous_case_sets':{'r001_count':259,'r002_count':299,'preserved_read_only':True},'migration_count':len(migrations),'migration_disposition_counts':dict(collections.Counter(x['disposition'] for x in migrations)),'case_migrations':migrations,'planned_tests':tests,'planned_test_count':len(tests),'business_scenarios_ref':ref(OUT/'business-scenarios-r003.json','runtime_fixture'),'reusable_fixtures_ref':ref(OUT/'reusable-fixtures-r003.json','runtime_fixture'),'evidence_layers':{'dataease_product_e2e':'real DataEase + approved isolated backend/account/resource fixture; no fake Page; missing environment => not run/setup failure','real_browser_synthetic_page_helper_contract':'real Chromium page/DOM/network from synthetic HTML; only POM/assertion helper contracts','offline_business_data':'Python stdlib checks synthetic wire/CSV; no real DB claim','offline_image_contract':'locked pngjs/standard buffer; no browser appearance claim','framework_service_spike':'selected-release standard webServer bounded toy subprocess, not real JAR/DB'},'original_denominators_unchanged':['CR01-CR24','QAC01-QAC11','7 Sessions','DEV49','existing58/733/290/S04839-184-9/S051203-202id-4-2'],'red_green_policy':'原23旧行为输入不改；未来同业务semantic GREEN使用真实新库/Playwright/Python业务函数。框架/库错误不是产品RED；框架专属退役不关闭原CR。','no_snapshot_auto_accept':True,'scope_delta':{'authority':'用户新技术路线指令','change':'退役未通过设计派生的自研基础设施合同，逐案责任映射；不删除原业务义务','approval_status':'explicit_user_steering_for_route_change_not_acceptance_or_release'}}
dump(S052/'cases-r003.json',cases)

risks=[]
def risk(id,category,evidence,trigger,impact,owner,next,decision=False,disp='open_not_accepted'):
 risks.append({'risk_id':id,'category':category,'evidence_or_unknown':evidence,'trigger':trigger,'impact':impact,'owner':owner,'near_term_action_and_validation':next,'needs_user_decision_now':decision,'decision_trigger':'若最小复用补充仍无法满足原must-have，提交具体范围/环境选择，不能自行延期或关闭' if category=='original_must_have_unclosed' else None,'current_disposition':disp,'original_obligation_closed':False})
risk('R-DEPENDENCIES','execution_dependency','4包当前不可解析；精确release/LICENSE/integrity/体积及Chromium来源Unknown；npm metadata DNS ENOTFOUND','准备安装/运行','无法声称可重放/实测成熟工具覆盖','Builder/root','网络恢复后只读核精确release与许可、Node24/平台要求，锁private package/shrinkwrap，匹配准入后安装；本轮不安装')
risk('R-E2E-FIXTURE','execution_dependency','真实应用版本、隔离测试账号/数据源/资源归属及恢复API当前未核','运行56产品场景尤其save/role','Context隔离不等于DB隔离；不能用skip/mock补齐通过','root/环境owner','取得可定位非生产owned fixture instance；预检原生API读回ID/字段/初始树/角色层；workers1/retries0；缺失则E2E未运行')
risk('R-APPLICATION-EXIT','original_must_have_unclosed','当前webServer文档不足以证明ready后自然7、raw signal/预期stop/lease区分','服务已ready后自然失败或租约结束','外层通过可能不能证明应用成功，CR22不能关闭','Design/Builder/独立Validation','锁版本核webServer源码并跑before/after-ready7/expected stop/lease spike；若有缺口，仅补直接exit记录或报告明确缺口，不重建manager')
risk('R-GROUP-CLEANUP','original_must_have_unclosed','旧leader自然退出仍有同组子孙已有真实反例；新webServer本地未测','leader退出、group不可观察或身份变化','leader回收不足以证明安全清理；不能扫外部进程','Builder/独立Validation','标准webServer小型spike带同组限时子孙及独立sentinel，观察TERM/KILL与最终组状态；unknown/remains必须保持缺口，不写success')
risk('R-PARENT-CRASH','nonblocking_residual','父SIGKILL/系统崩溃/逃逸组原设计与新框架都未证明覆盖，原明确非目标','不可捕获父终止/脱组','可能残留服务，框架复用不承诺全OS恢复','环境owner','保持明确限制和手工定位owned运行的恢复说明；不为此造全进程治理平台')
risk('R-PNG-SYNTAX','nonblocking_residual','pngjs文档声明checkCRC默认true；选定release对duplicate IHDR/APNG/宽容解析仍Unknown','非典型或多义PNG','不提供完整PNG语法合规证明；不应把库接受直接扩成格式权威','维护owner','锁版验证常见损坏拒绝及记录重复IHDR等观察；尺寸/strict/坏输入原目标需通过；不实现自有chunk/CRC/filter解析器')
risk('R-STRICT-RGBA','original_must_have_unclosed','文档data为RGBA；当前未验证选版alpha0/部分alpha/gamma/AA转换语义','用视觉容差替代strict或decoder改变像素','可能放宽原像素完全相等要求，CR23未闭合','Builder/独立Validation','pngjs+Buffer路径跑transparentRGB/alpha128vs129/opaqueRGBvsRGBA/单级AA/尺寸/字节异像素同；视觉matcher不能作为strict oracle')
risk('R-VISUAL-ENV','nonblocking_residual','截图受浏览器/OS/字体/GPU影响；当前无真实baseline审批','跨平台截图比较','视觉差异可能非业务错误；不能自动接受新snapshot','测试维护owner','固定项目browser/viewport/字体环境，区分字节/strict/视觉；保留旧原图，只人工review明确新baseline，禁止update-snapshots自动接受')
risk('R-ENV-MERGE','original_must_have_unclosed','webServer.env默认process.env，选定版本merge行为Unknown','父env含未声明变量','JAR最小env契约未证明','Builder','核选版源码+额外env哨兵spike；必要时标准env -i或极小固定preflight，仅记录key名，不输出secret')
risk('R-HELPER-PRODUCT','nonblocking_residual','合成页面helper/离线数据均是较低证据层','后续汇总只看绿数','可能把真实浏览器合成页面误写产品端到端通过','root/独立Validation','标准project/测试名/报告层分开，逐56场景检查产品环境结果；缺产品层保留未运行，不用总case数替代验收')
risk('R-CSV-EVIDENCE','original_must_have_unclosed','业务oracle/新valid fixture已设计，Python维护函数未实现','normal/-O、空观察、HTTP/code/resource/配对/聚合变异','仍可能误报证据成功，CR24不能因换框架关闭','Builder/独立Validation','小函数用csv/Decimal显式异常；unittest+CLI在两模式消费同字节，目标反控金额/配对/样本缺失；不将离线通过当真实DB')
risk('R-REPORT-DATA','nonblocking_residual','Playwright trace/截图/storageState可能包含实际登录与业务信息','开启trace或打包重放','测试凭据/真实连接可随artifact外带','测试维护/环境owner','auth state只在私密运行目录；trace按失败/重试最小保留并脱敏，不纳入公开归档；不在运行日志打印配置内容')
dump(S052/'residual-risks-r001.json',{'schema_version':'s052_residual_risks_v1','session_id':'DE-EXEC-S052','authority_ref':ref(S052/'tooling-steering-source-r001.md','authority'),'risks':risks,'notification_intent':'将复用后剩余风险知会用户；登记不是已修复、接受延期或原must-have关闭','category_counts':dict(collections.Counter(r['category'] for r in risks)),'status':'design_candidate_not_independently_reviewed'})
dump(OUT/'dependency-plan-r003.json',{'package_root':'core/core-frontend/tests/quality/s052-tooling','private':True,'direct_dev_dependencies':[{'name':'@playwright/test','exact_version':None,'selection':'required','verification':'not installed; release pin pending'},{'name':'pngjs','exact_version':None,'selection':'required strict decoder','verification':'not installed; release pin pending'}],'not_selected_direct':['playwright (redundant separate direct dependency)','pixelmatch (visual function already supplied by framework)'],'lock':'npm-shrinkwrap.json','root_ignore_change':False,'production_dependencies_change':False,'version_selection_gate':['exact version','release package LICENSE/NOTICE','dist.integrity','dependency lock','unpackedSize/browser download size','Node24/darwin-arm64 support'],'install_executed':False})
print(json.dumps({'old_migrations':len(migrations),'dispositions':cases['migration_disposition_counts'],'planned_tests':len(tests),'business_scenarios':len(business),'reused_file_fixtures':len(reused_fixtures),'risk_categories':dict(collections.Counter(r['category'] for r in risks))},ensure_ascii=False))
