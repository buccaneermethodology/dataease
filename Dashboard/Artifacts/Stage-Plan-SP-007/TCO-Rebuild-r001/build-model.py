from pathlib import Path
import json,hashlib,copy,datetime
B=Path(__file__).resolve().parent;R=B.parents[3];W=R/'.kym-tco/dataease-quality-remediation';K=R/'Dashboard/Artifacts/Stage-Plan-SP-007/KYM-Rebuild-r001'
def read(p):return json.loads(p.read_text())
def save(p,x):p.parent.mkdir(exist_ok=True,parents=True);p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def digest(x):return 'sha256:'+hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def ref(p):return {'path':str(p.relative_to(R)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
kym=read(W/'kym/drafts/goal-rebuild-r001.json');s={x['id']:x for x in kym['statements']};catalog=read(K/'source-catalog.json');old=read(W/'tco/models/quality-current-r001.json');oldcov=read(W/'tco/proposals/quality-current-r001.json');config=read(W/'config.json')
parts={**read(B/'parts/m1-m13.json'),**read(B/'parts/m14-m26.json')};assert set(parts)=={f'm{i}' for i in range(1,27)}
# 身份保持与显式分裂；旧聚合能力只作为组织节点，不进入新能力分母。
IDS={1:'snapshot_identity',2:'history_restore',3:'config',4:'save_settle',5:'save_success',6:'paste',7:'resource_dispose',8:'identity_cleanup',9:'paste_capability',10:'query_rebuild',11:'config_equal',12:'json_clone',13:'async',14:'diagnostic_detail',15:'clipboard_ttl',16:'no_side_effect',17:'type_contract',18:'regression_runner',19:'harness_scope',20:'observation',21:'process',22:'image',23:'evidence_check',24:'persistence',25:'map_query',26:'replay_bundle'}
SPLITS={'history':[1,2],'save':[4,5],'dispose':[7,8],'query':[10,11,12],'diagnostic':[14,15],'regression':[16,17,18,19,26]}
OLD_FOR={1:'history',2:'history',3:'config',4:'save',5:'save',6:'paste',7:'dispose',8:'dispose',9:'paste',10:'query',11:'query',12:'query',13:'async',14:'diagnostic',15:'diagnostic',16:'regression',17:'regression',18:'regression',19:'regression',20:'observation',21:'process',22:'image',23:'evidence_check',24:'persistence',25:'map_query',26:'regression'}
oldnodes={x['id']:x for x in old['nodes']};oldrows={x['tco_node_id']:x for x in oldcov['records']};nodes=[];projection=[]
for name,children,topic in [('quality',['editor','tools'],'编辑用户和维护者需要可靠的编辑结果以及可信的回归判断。'),('editor',['history','config','save','paste','dispose','paste_capability','query','async','diagnostic','persistence','map_query'],'编辑用户需要理解快照、保存、粘贴、查询与诊断各自承担的逻辑。'),('tools',['regression','observation','process','image','evidence_check'],'维护者需要可信的检查输入、结果和项目专用的观察步骤。')]:
 n=copy.deepcopy(oldnodes[name]);n.update(children=children,topic=topic,source_statement_refs=['scope_boundary']);nodes.append(n)
for oldid,nums in SPLITS.items():
 o=oldnodes[oldid];nodes.append({'id':oldid,'node_kind':'mc','title':o['title']+' · 拆分总览','topic':o['topic'],'scope':o['scope'],'purpose':o['purpose'],'source_statement_refs':[f'function{n:02d}_topic_text' for n in nums],'children':[IDS[n] for n in nums]})
for i in range(1,27):
 m=parts[f'm{i}'];nid=IDS[i];m['tco_node_id']=nid;assert m['id']==f'M{i}' and m['node_id']==f'function{i:02d}'
 # 一个M的决策责任由一个模块承担；普通编辑/图片组是消费入口，不是共同决策者。
 if i==4:m['owner']='画布保存请求协调器（推断）'
 if i==14:m['owner']='复制粘贴DEV诊断状态模块（推断）'
 if 'scope_boundary' not in m['source_statement_refs']:m['source_statement_refs'].append('scope_boundary')
 for st in m['source_statement_refs']:assert st in s,st
 for j,step in enumerate(m['steps'],1):
  assert len(step)==3 and step[0] and step[1]
  for target,condition in step[2]:assert isinstance(target,int) and j<target<=len(m['steps']) and condition
 # 每项业务输入/输出单列为真实语义分母，不套所有M同一对泛化合同。
 inp=[{'id':nid+f'_input_{j}','label':text,'artifact_type':'业务输入','required':True} for j,text in enumerate(m['input'],1)]
 out=[{'id':nid+f'_output_{j}','label':text,'artifact_type':'业务结果','required':True} for j,text in enumerate(m['output'],1)]
 reqs=[{'id':nid+f'_requires_input_{j}','category':'input','ref':'inputs.'+x['id'],'mandatory':True} for j,x in enumerate(inp,1)]+[{'id':nid+f'_requires_output_{j}','category':'output','ref':'outputs.'+x['id'],'mandatory':True} for j,x in enumerate(out,1)]
 ruleids=[f'function{i:02d}_rule_{j}' for j in range(1,4)];rules=[s[x]['text'] for x in ruleids]
 outputs=[o['id'] for o in out];validation=m['operation']=='validate'
 n={'id':nid,'node_kind':'m1','title':m['id']+' · '+m['title'],'topic':m['topic'],'scope':{'boundary':{'included':m['included'],'excluded':m['excluded']}},'purpose':m['purpose'],'source_statement_refs':m['source_statement_refs'],'children':[],'capability_type':'用户能力' if i<16 or i in [24,25] else '维护能力','inputs':inp,'outputs':out,'execution_semantics':{'operation':m['operation'],'materialized_output_ids':[] if validation else outputs,'validated_output_ids':outputs if validation else [],'unresolved_output_ids':[]},'decision_semantics':{'type':'业务处理' if i<16 else '检查与维护处理','decision_inputs':[x['id'] for x in inp],'decision_outputs':[],'terminal_outcomes':[],'failure_outcomes':[],'decision_rules':rules,'authority_owner':m['owner']},'metadata_requirements':[],'coverage_requirements':reqs,'mandatory_coverage_requirement_ids':[x['id'] for x in reqs],'excluded_outputs':[],'invariants':rules,'witness_artifact_refs':[nid+'_witness'],'negative_fixture_refs':[nid+'_negative'],'traceability_refs':ruleids,'claim_exclusions':[{'id':nid+'_claim_limit','category':'coverage_acceptance','claim':'人工阅读候选与历史保护不批准产品、真实权限或原Goal完成；流程展开不等于本轮逐步运行。','source_refs':['scope_boundary'],'rationale':'本轮只根据最新KYM解释目标逻辑，原修复Goal暂停。'}]}
 nodes.append(n);projection.append({'m_id':m['id'],'node_id':nid,'kym_node_id':m['node_id'],'business_rule_refs':ruleids,'old_node_id':OLD_FOR[i],'relationship':'split_child' if OLD_FOR[i] in SPLITS else 'preserved' if nid==OLD_FOR[i] else 'explicit_new_capability','reason':'按最新KYM独立功能边界展开；源业务规则和原始分母保留，不从旧聚合Coverage自动继承完整运行。'})
byid={n['id']:n for n in nodes};profiledata=[];profiles=[];allreq=[]
# 原Profile两条要求精确承接其旧映射，经旧ID->新叶子展开；六切片只使用KYM显式关联集合。
def leaves(oldids):return list(dict.fromkeys(IDS[j] for oid in oldids for j in (SPLITS[oid] if oid in SPLITS else [next(n for n,v in IDS.items() if v==oid)])))
# 最新各切片要求到M的语义匹配，不能把整片每条要求都泛化映射到全部M。
REQ_MAP={
'quality_slice_01':[[16,17],[18,20],[26],[18,19]],
'quality_slice_02':[[1],[2],[3],[4],[4],[5],[4],[24]],
'quality_slice_03':[[6,9],[7,8]],
'quality_slice_04':[[10],[11],[12],[10,4,6,9],[13]],
'quality_slice_05':[[14],[14,15]],
'quality_slice_06':[[20],[21,22,23]]}
# 内容必须核原要求语义；一条要求中包含多个效果时所有责任M均映射。
for t in kym['target_profiles']:
 pid=t['id'];rp=next(x for x in catalog['reader_index']['profiles'] if x['id']==pid);ms=list(rp['m_ids']) if pid!='quality_bi_01' else [f'M{i}' for i in range(1,27)];reqrows=[]
 for j,rid in enumerate(t['requirement_refs']):
  if pid=='quality_bi_01':mapped=leaves(old['target_profiles'][0]['requirements'][j]['node_ids'])
  else:mapped=[IDS[n] for n in REQ_MAP[pid][j]]
  for target in mapped:
   alias='M'+str(next(i for i,value in IDS.items() if value==target))
   if alias not in ms:ms.append(alias)
  reqids=[q['id'] for n in mapped for q in byid[n]['coverage_requirements']]
  r={'id':rid,'source_requirement_ref':rid,'title':s[rid]['text'],'node_ids':mapped,'coverage_type':'direct','validation_owner':'独立于实现者的业务与回归审查者','witness_evidence_mapping':[{'node_id':n,'witness_ref':n+'_witness','rationale':'按该能力原规则与具体路径核历史证据，不以本轮流程文本替代运行。'} for n in mapped],'nf_evidence_mapping':[{'node_id':n,'negative_ref':n+'_negative','rationale':'只使用映射能力自己的反例边界；缺少部分继续保留。'} for n in mapped],'claim_ceiling':t['claim_ceiling'],'missing_items':[],'required_coverage_requirement_ids':reqids,'acceptance_predicates':[s[rid]['text']],'gap_policy':'mandatory_gap_blocks_met'}
  r['claim_ceiling']+=' 该映射只判断本条“'+s[rid]['text']+'”；共享报告须按本条对应轨迹核对，不能由另一条要求的通过代替。'
  for n in mapped:
   if rid not in byid[n]['source_statement_refs']:byid[n]['source_statement_refs'].append(rid)
  reqrows.append(r);allreq.append({'id':rid,'source_statement_ref':rid,'description':s[rid]['text']})
 profiles.append({'id':pid,'label':t['label'],'source_target_id':pid,'description':('non_executable_vision_profile；' if pid=='quality_bi_01' else '本轮KYM实施切片候选；')+t['objective'],'claim_ceiling':t['claim_ceiling']+' 本候选不能单独用于原Goal收口，原完整修复分母继续独立核对。','coverage_goals':copy.deepcopy(old['target_profiles'][0]['coverage_goals']),'requirements':reqrows})
 profiledata.append({'id':pid,'label':t['label'],'objective':t['objective'],'requirement_refs':t['requirement_refs'],'m_ids':ms,'question_refs':[],'description':('原长期方向总览，不作为第七个实施切片或原Goal完成分母。' if pid=='quality_bi_01' else '实施切片候选；其成果边界不由Session完成状态代替。'),'node_ids':rp.get('node_ids',[])})
 if pid=='quality_bi_01':profiledata[-1]['description']+=' 为便于看全貌列出26个M，其中M9是上下文关联；本总览两条源要求当前直接映射25个M。M9在TP3、TP4具体要求中承担粘贴通道与共同协调责任。'
 # 按reader_index显式归属映射未决问题，不群发全局问题。
 def nodestmts(n):return n['statement_refs']+sum([nodestmts(c) for c in n['children']],[])
 treemap={}
 def walk(n):
  treemap[n['id']]=n
  for c in n['children']:walk(c)
 walk(kym['tree'])
 selected=set(rp.get('statement_ids',[]))
 for nodeid in rp.get('node_ids',[]):
  if nodeid in treemap:selected.update(nodestmts(treemap[nodeid]))
 profiledata[-1]['question_refs']=[x['id'] for x in kym['statements'] if x['support_status']=='unresolved' and x['id'] in selected]
model=copy.deepcopy(old);model.update(model_revision='r002',base_model_digest=digest(old),source_kym_revision='r007',nodes=nodes,target_profiles=profiles,traceability_catalog={'requirements':allreq,'acceptance_criteria':[],'non_functionals':[{'id':IDS[i]+'_negative','node_id':IDS[i],'status':'historical_bounded_evidence' if i not in [20,21,22,23,24] else 'planned_not_executed','description':'反例按本M三条KYM原规则与历史报告定位；本轮只解释，不新增运行。'} for i in range(1,27)],'witness_artifacts':[{'id':IDS[i]+'_witness','node_id':IDS[i],'status':'historical_bounded_evidence' if i not in [20,21,22,23,24] else 'planned_not_executed','description':'历史报告与维护入口须按本M范围使用；新流程为推断，不代表全步骤新运行。'} for i in range(1,27)],'required_outputs':[]},claim_ceiling='candidate_not_approved；源为已独立审阅的KYM r007草稿，CLI正式登记依赖未满足；仅人工阅读与语义/来源检查，不恢复修复或声称运行提升。',lineage=[{'source_kym_draft':ref(W/'kym/drafts/goal-rebuild-r001.json'),'source_kym_registration':'draft_only_not_stored','base_model':ref(W/'tco/models/quality-current-r001.json'),'projection_ledger':str((B/'projection-ledger.json').relative_to(R)),'old_to_new':{k:[IDS[n] for n in v] for k,v in SPLITS.items()},'grouping_rationale':'旧聚合M改为同id组织组以保留身份与完整语义；新叶子按独立输入/结果拆分，组不计入分母，状态各自判断。','scope_boundary':'原24CR/11QAC/7Sessions保留；旧15->新26是分解变化，不是修复进度；没有新运行见证。'}])
mp=W/'tco/models/quality-rebuild-r001.json';save(mp,model);save(B/'projection-ledger.json',{'schema':'quality_capability_projection_v1','source_kym':ref(W/'kym/drafts/goal-rebuild-r001.json'),'base_model':ref(W/'tco/models/quality-current-r001.json'),'old_m1_count':15,'new_m1_count':26,'mapping':projection,'profile_source_requirement_count':sum(len(t['requirement_refs']) for t in kym['target_profiles']),'original_denominators':{'CR':24,'QAC':11,'Sessions':7}})
# 仅明确有历史实现/回归边界的能力沿用相关保护，拆分后各记录保留适用边界。
records=[];status={}
GAPS={1:'普通/代理身份已有局部保护；完整编辑链与浏览器事件仍须按原场景核。',2:'实际Pinia与恢复绑定已有有界保护；跨保存重开连接另归M24。',3:'普通/受管一次确认已有组件路径保护；真实UI受影响入口按必要连接核。',4:'结算/退役、乱序及身份窄例外已有有界保护；远端持久化重开仍未完成。',5:'未知结果与本地异常已有有界保护；不能推出服务器保存重开已验。',6:'发布/恢复与提交后清理已有有界保护；SDK内部及完整浏览器场景仍有边界。',7:'逐项清理已有受控异常保护；真实GPU、SDK内部及堆不由该证据证明。',8:'身份失效/逐订阅者通知有界保护；真实权限仍为原延期边界。',9:'协调与能力来源已有有界保护；不扩大renderer或metadata支持范围。',10:'三入口原规则有界保护；额外S050-V-N01未修，完整支持域不能称无缺陷。',11:'对象无序/数组有序比较已有合法形态回归；不是任意JS对象比较。',12:'合法特殊键/原型及嵌套独立有回归；不覆盖任意实例序列化。',13:'模型与真实Select轨迹已有有界保护；具体组件请求/展示差异保留。',14:'两调用方与展开详情有界保护；未测生产提速比例。',15:'截止时间/TTL有受控保护；不把未知时间或身份变化默认为仍可使用。',16:'真实有限副作用端口有对照；没有宣称全产品所有副作用均被观测。',17:'类型正反例有入口保护；普通编译成功不能替代目标反例。',18:'可信回归入口有界交付；完整QAC08与交付可得性仍待对账。',19:'隔离/资源恢复有界交付；未知mock导入和全环境仍按明确边界处理。',20:'S052 PR2-B01真实wire来源/关联与PR2-B02动作前置及预期仍阻断。',21:'标准webServer能力与特殊退出语义仍需匹配准入后的有限验证；无新实现。',22:'pngjs等成熟库方案已选；严格像素/尺寸差异的真实UUT尚未落地通过。',23:'普通及python -O的证据检查仍待S052修复，不能以规划作已检出。',24:'本Goal完整保存→离开→重开及服务端持久化连接尚缺证据，归S053。',25:'已有真实Handler+合成H2及历史真实库材料；具体DB/Provider/身份矩阵仍待S053。',26:'S047有候选重放输入保护；纯Git检出、ignored源码与预备依赖的可得性仍待QAC08。'}
for i in range(1,27):
 nid=IDS[i];o=oldrows[OLD_FOR[i]];n=byid[nid];planned=i in [20,21,22,23,24]
 state='design_only' if planned else 'test_bound';life='contract_defined' if planned else 'implemented';posture='not_validated' if planned else ('producer_checked' if i==25 else 'independently_validated')
 ev=copy.deepcopy(o['evidence'])
 # 保持可信旧证据角色，另加真实原目标/最新KYM来源的绑定，不将candidate当运行证据。
 for e in ev:
  if 'artifact_digest' in e and e['kind']!='command':assert hashlib.sha256((R/e['ref']).read_bytes()).hexdigest()==e['artifact_digest'].split(':')[-1],e['ref']
 rows=[{'requirement_id':q['id'],'coverage_state':state,'evidence_refs':[e['ref'] for e in ev],'notes':q['ref']+'对应本M具体输入/结果；'+GAPS[i]+'；新流程步骤是解释性展开，不是逐步新运行。'} for q in n['coverage_requirements']]
 records.append({'tco_node_id':nid,'coverage_state':state,'evidence_peak_state':state,'effective_state':state,'claim_state':state,'capability_lifecycle_state':life,'validation_posture':posture,'resolution_status':'resolved','claim_ceiling':GAPS[i]+'本轮无产品运行或新的runtime见证，不自动继承旧聚合能力的全范围。','evidence':ev,'requirement_coverage':rows,'missing_coverage_requirement_ids':[]})
 status[f'M{i}']={'coverage_state':state,'lifecycle':life,'validation_posture':posture,'historical_basis':OLD_FOR[i],'remaining_work':GAPS[i],'tsp_state_separated':True}
cp=W/'tco/proposals/quality-rebuild-r001.json';coverage=copy.deepcopy(oldcov);coverage.update(source_tco_model=str(mp.relative_to(W)),source_tco_model_digest=digest(model),proposal_id='quality-tco-rebuild-r001',records=records);save(cp,coverage)
reader={'schema':'quality_tco_reader.v1','title':'第三个Goal代码审查修复 · TCO详细树形候选','boundary':'基于KYM r007草稿的人工阅读候选。原修复Goal暂停；原24CR/11QAC/7Sessions与20/24有界处置保持。本轮没有新产品运行，CLI完整包与真实浏览器不默认通过。','kym_ref':{'path':str((W/'kym/drafts/goal-rebuild-r001.json').relative_to(R)),'sha256':ref(W/'kym/drafts/goal-rebuild-r001.json')['sha256'],'revision':'r007'},'modules':parts,'profiles':profiledata,'statements':kym['statements'],'source_catalog':str((K/'source-catalog.json').relative_to(R)),'kym_path':str((W/'kym/drafts/goal-rebuild-r001.json').relative_to(R)),'model_path':str(mp.relative_to(R)),'coverage_path':str(cp.relative_to(R)),'status_snapshot':status,'global_question_refs':[x['id'] for x in kym['statements'] if x['support_status']=='unresolved' and not any(x['id'] in p['question_refs'] for p in profiledata)],'projection_ledger_path':str((B/'projection-ledger.json').relative_to(R))}
save(B/'reader-data.json',reader)
print(json.dumps({'model':str(mp),'M':26,'groups':len(nodes)-26,'profiles':len(profiles),'requirements':len(allreq),'steps':sum(len(x['steps']) for x in parts.values()),'edges':sum(len(st[2]) for x in parts.values() for st in x['steps']),'IO_requirements':sum(len(x['coverage_requirements']) for x in nodes if x['node_kind']=='m1')},ensure_ascii=False))
