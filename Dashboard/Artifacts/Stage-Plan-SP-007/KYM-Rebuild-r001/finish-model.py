from pathlib import Path
import json
import datetime
import importlib.util
import hashlib
import copy

B = Path(__file__).resolve().parent
R = B.parents[3]
W = R / '.kym-tco/dataease-quality-remediation'

# 独立历史分析只补来源索引，不拿它代替原始运行证据。
catalog = json.loads((B/'source-catalog.json').read_text())
mp=W/'sources/history-assessment-a77d66130730.manifest.json'
m=json.loads(mp.read_text())
entry={'key':'history','source_id':m['source_id'],'manifest_ref':str(mp.relative_to(W)),'manifest_path':str(mp.relative_to(R)),'snapshot_path':str((W/m['snapshot_ref']).relative_to(R)),'original_path':str((B/'validation/history-assessment.md').relative_to(R)),'snapshot_sha256':m['digest'].removeprefix('sha256:'),'line_count':m['line_count'],'turns':m['turns']}
catalog['by_key']['history']=entry;catalog['by_source_id'][entry['source_id']]=entry
(B/'source-catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')

spec=importlib.util.spec_from_file_location('author',B/'model-authoring.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
profiles,rprofiles,functions=a.main()
add=a.add;br=a.branch;sr=a.source_ref

docs=br('documents','source_materials','哪些材料支持本版')
for id_,title,text,key,needle in [
 ('source_goal','原始目标和合同','原Goal、24项台账和11项验收条件是修复分母；本次KYM重新组织说明，不替换它们。','goal','目标、范围与非目标'),
 ('source_history','全过程历史入口','本轮独立历史分析把材料分为全文读取、引用复核、仅入口索引和未读底层日志。七个阶段均有历史入口，但长日志、原始运行输出和源码归档没有全部逐行重验。','history','阶段覆盖完整'),
 ('source_corrections','先前判断的更正','已有地图回归、真实库历史材料、空关联政策、粘贴提交后清理和watchdog退出含义，都曾纠正过原审查预设；本版按更正后的边界解释。','corrections','必须更正'),
 ('source_current','这份材料是什么','本次只交付候选JSON、由它生成的Markdown和思维导图，来源可回查；这些文件不是新的产品运行或原Goal完成证明。','user',None)]:
 add(docs,id_,text,[sr(key,needle)],title=title)
add('documents','raw_review_question','原始聊天全文的稳定导出文件在哪里？当前可定位材料包括结构化台账，但原聊天逐字原件的入口尚待确认。',[sr('ledger','"source"'),sr('original')],support='unresolved',type_='question',title='原聊天的逐字来源')

problem_specs=[
 ('wire','真实观察输入怎样接进新检查','S052检查所需的事件字段，如何从真实DataEase请求和响应中得到并可靠配对？哪些是原接口字段，哪些只是采集时附加的信息？','s052_pre-review-r002','PR2-B01'),
 ('oracle','操作前置和恢复值','没有复制动作的DEV控制场景，应观察什么？五类非保存场景应恢复200还是检查保存后的500？每个场景的唯一预期仍需先修清楚。','s052_pre-review-r002','PR2-B02'),
 ('save_reopen','保存重开的真实连接','当前保存结算已有有界保护，但同一个资源保存、离开、重新打开后的配置与结果，尚缺哪些可复用或新验证的证据？','goal','QAC-03'),
 ('map_matrix','已有数据库和权限覆盖','已有地图H2与历史真实库材料分别支持哪些数据库、版本、Provider、身份和场景？可复用、缺证和未知项的逐列清单尚待S053完成。','goal','QAC-10'),
 ('delivery','干净检出和候选包的差别','本地ignored地图回归、runner和预备jar/classes如何让接收者取得？哪些已经能从候选包重放，哪些仍不属于纯Git检出可运行？','goal','QAC-08'),
 ('n01','原24项外的额外查询问题','重复关联ID配额外Map键被接纳的S050-V-N01仍未修；后续由谁接纳或处理，是否另列修复范围？它不能被CR08–10已关闭吞掉，也不能算新增已确认CR25。','n01',None),
 ('whole','完整修复包的最终结论','剩余CR、DEV49类型清单、必要连接、完整diff和最终状态尚未一起对账；S053何时具备完整独立复核条件？','goal','QAC-11')]
problem_nodes={}
for pid,title,text,key,needle in problem_specs:
 add('problems_unsolved','problem_'+pid,text,[sr(key,needle)],support='unresolved',type_='question',title=title)
 problem_nodes[pid]='problem_'+pid+'_node'

for id_,title,text,key,needle in [
 ('standard_compat','公共契约兼容','默认保留后端API、持久化结构和组件公共事件；确需修改时，先列出全部调用方和兼容方案。','goal','默认保持后端'),
 ('standard_evidence','证据分层','代码存在、用例准备、实际运行、独立判断和完整场景验收分别说明；缺环境、未运行和行为失败不能混成一个状态。','stage','验证分层'),
 ('standard_reuse','验证工具复用','浏览器、图片解码和进程通用能力优先评估成熟方案；项目只补DataEase专用逻辑，风险登记不等于已修复或已同意延期。','tool_selection',None),
 ('standard_authority','状态和建议的区别','本轮M/TSP、切片及计划建议按用户授权组织；候选建议不自动成为原Goal的新完成条件，也不恢复执行。','user',None)]:
 add('standards',id_,text,[sr(key,needle)],type_='requirement',title=title)

for id_,title,text,key,needle in [
 ('deliverable_repair','原Goal的修复交付','原Goal要交付成立问题的代码修复、必要结构调整、可信回归、维护工具和逐项处置记录；误报或不适用也要有可追溯反证。','goal','逐项核实并处理'),
 ('deliverable_current','本次KYM材料','本次提供候选KYM JSON、确定性Markdown、离线可筛选思维导图、来源清单与重建说明。','user','最后再输出'),
 ('deliverable_final','完整修复包的收尾材料','原Goal最终还需要全部发现处置、实际diff、调用方影响、独立最终审查、Dashboard和匹配的Stop Gate；当前不预造这些通过材料。','goal','QAC-11')]:
 add('deliverables',id_,text,[sr(key,needle)],title=title)

for id_,title,text,key,needle in [
 ('tools_current','已有回归和重放入口','已有Node、TypeScript、真实Vue/Pinia及受控组件回归，还有版本化runner和候选重放入口；应先核其保护和适用版本。','regression_readme',None),
 ('tools_candidate','浏览器和图片候选工具','S052当时已评估Playwright Test、pngjs和webServer；版本、许可元数据及源码判断不等于已在本Goal安装或实际运行。','s052_pre-review-r002','当前精确候选'),
 ('tools_map','已有地图回归','SymbolicMapFilterRegression和runner本地已有；合成H2会执行真实Handler。后端预备产物、Provider和权限边界另列。','corrections','已有真实Handler的H2回归')]:
 add('equipments_and_tools',id_,text,[sr(key,needle)],title=title)
add('equipments_and_tools','tools_env_question','后续验证所用的自有非生产实例、测试账号、测试数据和环境恢复资源分别在哪里，何时可用？',[sr('s052_pre-review-r002','不证明S052独占')],support='unresolved',type_='question',title='后续验证环境')

# Schedule是唯一进展与建议阅读分支，Business Rules不混入Coverage成熟度。
status=br('schedule','current_snapshot','当前观察到哪里')
add(status,'schedule_paused','原修复Goal当前处于暂停。本次只重建材料，不因为旧文件里的active或doing就自动恢复它。',[sr('native')],title='父Goal暂停')
add(status,'schedule_counts','原24项中20项有界关闭，未关闭的是CR21–24；11项QAC中关闭的是02、04、05、06、07，其余六项继续保留。这些计数不是产品完成率。',[sr('ledger','"closed_count"'),sr('history','QAC总数')],title='原分母和有界成果')
add(status,'schedule_seven','S047–S051已经完成各自历史有界交付；S052仍在设计/预审，完整实现未准入；S053尚未执行。五个阶段完成不能替代完整用户场景通过。',[sr('history','QAC总数')],title='七阶段现态')
oldplan=br('schedule','historical_plan','原实施顺序与优先级')
add(oldplan,'schedule_order','原调度顺序固定为S047→S048→S049→S050→S051→S052→S053；技术上有较早开展条件，不等于已获跳序或并行授权。',[sr('stage','调度顺序固定')],title='原先怎样排')
add(oldplan,'schedule_priority','先让回归检查可信，再修撤销/确认/保存的状态问题；行为稳定后收敛共享流程。粘贴、查询、诊断依次处理，辅助工具放后，最后做全量对账。这样优先处理可能写错状态或误报保存的风险。',[sr('history','历史事实：原固定顺序')],title='为什么先后这样安排')
history=br('schedule','execution_history','执行中怎样失败、修正和推进')
stage_data=[
 ('047','可信回归入口','最初缺污染检出、清单分母和干净重放；下一版又把类型检查交给Node、三个入口漏参数。修正后21个冻结案例、52入口得到历史独立有界支持，CR17–20关闭。','| S047'),
 ('048','撤销、确认和保存','预审先厘清两个保存入口的返回与终态通知。首轮实现虽主见证通过，仍查出非法普通形态绕过、本地异常静默和跨scope旧状态继承；修正并最终绑定后，六项CR及QAC02有界关闭，累计10/24。','| S048'),
 ('049','粘贴和资源','设计经历恢复预期、适配器、资源遗漏和补偿规则修正，中间准入只允许harness，不能当完整生产准入。之后仍发现普通地图刷新所有权和组件祖先报告漏检；修正后四项CR与QAC04有界关闭，累计14/24。','| S049'),
 ('050','查询重建和异步','设计先纠正无默认值、过滤未实际变化和空转换等问题。完整执行先55/57、731/733，再56/57、732/733，属于版本绑定执行问题，不是业务RED；修正后57/57、733/733。最终导航与历史文案也返修后，五项CR及QAC05/06关闭，累计19/24。','| S050'),
 ('051','诊断成本','设计先修缓存上下文、身份等价和异常通知，又纠正成功同值通知规则。首轮实现即使已有绿测，仍漏了图片组实际详情路径；补齐两个真实调用方后，CR15/QAC07有界关闭，累计20/24。58入口覆盖中57项新执行，1项复用原733同源记录。','| S051'),
 ('052','辅助工具','第一轮设计和入口都未通过，包含复制方向、region死路径、退出码、输入预期和进程子孙清理问题。成熟工具重规划后，第二轮完整设计仍FAIL、入口WEAK，两个业务合同阻断仍在；CR21–24没有关闭。','| S052'),
 ('053','完整修复包复核','尚未开展。原DEV49类型逐项对账、已有地图数据库/Provider/身份覆盖评估、保存重开和完整diff/状态最终独立复核继续保留。','| S053')]
stage_nodes={}
for sid,title,text,needle in stage_data:
    sn=br(history,'history_s'+sid,'S'+sid+' · '+title);stage_nodes[sid]=sn
    add(sn,'history_s'+sid+'_facts',text,[sr('history',needle)],time='past' if sid!='053' else 'current')
add(history,'history_corrections','登记阶段就纠正过几类预设：已有地图回归和历史真实库材料；清理失败不必反转已采用状态；watchdog先分清应用和清理契约；空关联先查原合同；相似代码也不能一律强合并。',[sr('history','| 规划登记')],time='past',title='最初计划也经过更正')

future=br('schedule','suggested_next','后续建议，尚未执行')
future_steps=[
 ('first','P1：先修清楚S052的预期','恢复执行后，先集中修真实wire字段配对，以及没有复制却要求500、非保存场景恢复值冲突这两类合同问题，再按原预算作有界复审。框架能稳定执行操作，但不会替人纠正预期。','s052_pre-review-r002','PR2-B01'),
 ('evidence','P1：先核已有保护，再定补多少','先按实际改动核既有可信回归和独立运行证据能否复用。对成立行为缺陷只补击中根因的最小回归；真实UI只补原义务缺少的连接，不因旧规划有56/259/299这些数字就重建同样数量的新测试。','history','后续建议（推断）'),
 ('tools','P1：做最小必要的工具补充','按成熟工具覆盖结果修PNG、Python证据检查和DataEase专用步骤；标准webServer只有在确有需要且具备匹配准入时作有限验证，缺什么才补什么。保留自然失败与主动停止的不同含义。','history','后续建议（推断）'),
 ('integration','P1：最后补完整连接与原分母对账','S052原四项处置成立并完成验证后，由S053核保存离开重开、DEV49受影响重跑或有依据复用、已有地图覆盖矩阵、全部24项及完整diff和最终独立状态。不能把未验项并入已通过。','history','后续建议（推断）'),
 ('extra','P2候选：单独处理额外N01','S050-V-N01已在原24项之外登记。建议由查询维护负责人先确认唯一ID及精确Map键集的期望，再决定是否另列修复；不把它暗加为当前第25项，也不把它藏起来。','n01',None)]
for id_,title,text,key,needle in future_steps:add(future,'future_'+id_,text,[sr(key,needle)],support='inferred',type_='proposal',time='future',title=title)
add('schedule','schedule_dates_question','后续恢复日期、投入人员和可用验证窗口是什么？现有历史没有足够依据给出完成日期或工期承诺。',[sr('stage','调度顺序固定'),sr('native')],support='unresolved',type_='question',title='日期与人员安排')

add('team','team_boundary','实现者负责交付修改；独立审查者负责复核；收尾负责人负责整理最终交付和执行状态。',[sr('execution_goal','职责与声明')],title='谁负责什么')
add('team','team_owner_question','未来长期维护这些回归入口、测试资源和故障预期的具体负责人是谁？现有历史列了执行职责，但未给出完整的长期维护交接人。',[sr('stage','每个 Session'),sr('goal','QAC-11')],support='unresolved',type_='question',title='长期维护归谁')

# 每个切片补出独立成果及跨切片连接；不把Session名称当达成证据。
slice_outcomes={
1:('接收一套明确版本的检查输入，能实际执行、检出目标错误、传播失败并恢复环境；可在其声明的依赖条件下独立复跑。','它为后续所有切片提供检查基础；S047完成不自动关闭全局QAC08。'),
2:('用户一次确认配置、撤销或重做后，实际组件仍可用；保存请求可靠结算且只有明确成功才报成功，完整保存重开另需证据。','其中M24跨到S053验证真实保存/加载连接；不能因为S048结束就把本切片全部宣告达成。'),
3:('支持的目标能完整采用过滤配置，提交中失败能恢复；组件和身份资源逐项退役，清理异常与已采用结果分开。','依赖查询重建的输入口径和已有图表查询语义；M25为既有地图保护的兼容依据，不是本切片新增地图缺陷。'),
4:('目标查询引用可安全重建，结构比较和克隆保留原语义；异步返回、取消和卸载按当前有效身份处理。','它为粘贴和配置确认提供共同规则；模型与组件保留合理差异，用独立预期约束共同部分。'),
5:('详情展开时可读当前响应，关闭时不反复生成整份详情；复制内容的有效期按截止时间判断。','诊断不接管真实权限或业务保存结果；已有两个调用方均需各自连接证据，不能只核其中一个。'),
6:('当前维护场景有清楚步骤与预期，应用自然失败不会被清理成功掩盖，图片和Python证据检查按明确语义报告。','复用TP1的可信执行与隔离原则；通用浏览器/图片/进程能力先复用成熟方案，业务预期仍由项目负责。')}
for idx,prof in enumerate(rprofiles[1:],1):
    pn='profile'+str(idx);one,two=slice_outcomes[idx]
    add(pn,f'slice_{idx}_outcome',one,[sr('goal')],support='inferred',title='可以单独核定的成果')
    add(pn,f'slice_{idx}_connections',two,[sr('stage'),sr('history')],support='inferred',title='与其他切片怎样连接')
    prof['node_ids'].append(stage_nodes[f'{46+idx:03}'])
    if idx==1:prof['node_ids'].append(problem_nodes['delivery'])
    if idx==2:prof['node_ids'].append(problem_nodes['save_reopen'])
    if idx==3:prof['node_ids'].append(problem_nodes['map_matrix'])
    if idx==4:prof['node_ids'].append(problem_nodes['n01'])
    if idx==6:prof['node_ids'] += [problem_nodes['wire'],problem_nodes['oracle'],'tools_env_question_node']
    # 本slice里的statement集合单列，M仍按单例ID归属。
    ids=[]
    def descend(n):
        ids.extend(n['statement_refs'])
        for c in n['children']:descend(c)
    descend(a.NODES[pn]);prof['statement_ids']=ids

questions=[{'id':s['id']+'_open','statement_refs':[s['id']],'summary':s['text'].strip('*'),'status':'open'} for s in a.STATEMENTS if s['support_status']=='unresolved']
revnum=max(int(p.stem.split('-r')[-1]) for p in (W/'kym/revisions').glob('kym-r*.json'))+1
model={'schema':'kym_tco.kym_model.v1','product_id':'dataease-quality-remediation','revision':f'r{revnum:03d}','base_revision':'r006','created_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'source_manifest_refs':list(dict.fromkeys(v['manifest_ref'] for v in a.SOURCES.values())),'statements':a.STATEMENTS,'tree':a.TREE,'target_profiles':profiles,'conflicts':[],'unresolved_questions':questions}
candidate=W/'kym/drafts/goal-rebuild-r001.json';a.save(candidate,model)
catalog=json.loads((B/'source-catalog.json').read_text())
catalog['reader_index']={'profiles':rprofiles,'modules':[{'id':f['node_id'],'title':'M'+str(i+1)+' · '+f['title'],'node_ids':[f['node_id']],'statement_ids':[]} for i,f in enumerate(functions)]}
(B/'source-catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
a.save(B/'model-summary.json',{'candidate_path':str(candidate.relative_to(R)),'revision_requested':model['revision'],'base':'r006','function_count':len(functions),'slice_profile_count':len(profiles)-1,'preserved_overview_profile_count':1,'statement_count':len(a.STATEMENTS),'question_count':len(questions),'inference_count':sum(s['support_status']=='inferred' for s in a.STATEMENTS),'original_denominators':{'CR':24,'QAC':11,'Sessions':7},'parent_goal':'paused','fact_basis':'历史入口与本次原生状态读回；无产品重跑'})
print(json.dumps({'candidate':str(candidate),'functions':len(functions),'profiles':len(profiles),'statements':len(a.STATEMENTS),'questions':len(questions)},ensure_ascii=False))
