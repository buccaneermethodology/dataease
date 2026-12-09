from pathlib import Path
import json,hashlib,datetime,copy
out=Path(__file__).resolve().parent;base=out.parent;root=base.parents[5]
sha=lambda b:hashlib.sha256(b).hexdigest()
original=json.loads((out/'legacy-policy-proposal-r001.json').read_text());proposal=copy.deepcopy(original)
proposal.update({'schema_version':'s049_legacy_policy_proposal_v2','status':'revised_pending_root_freeze_and_short_delta_review','created_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'previous_candidate':{'path':'legacy-policy-proposal-r001.json','sha256':sha((out/'legacy-policy-proposal-r001.json').read_bytes())}})
review_refs=[]
for name in ['review-r001.md','findings-r001.json','case-decisions-r001.json']:
 p=base/'validation-legacy-policy-r001'/name;review_refs.append({'path':str(p),'sha256':sha(p.read_bytes())})
proposal['concentrated_revision_inputs']=review_refs
proposal['scope_delta']=None
proposal['policy_evolution_source']='已批准design-r002 F03，保全原expected与旧runner，当前oracle另有identity。该演进本身沿原义务追溯。'
proposal['observer_contract']={
 'registration_identity':'每次真实replaceCleanup/add新建scope登记，绑定实际CleanupScope对象及原callback引用。编号由fixture的parent_registration/parent_attempt/创建顺序定位，禁止按key或函数合并。',
 'attempt_identity':'从同实际item的attempt进入/返回/throw读取，记录原callback引用、实际throw对象和phase；首错与每次throw分别核。',
 'instrumentation':'只读入口/record/catch观察，实际注册参数、this、原callback引用和返回/异常原样传递。禁止给同函数每代换wrapper从而绕过函数身份回归。',
 'phase_identity':'outer_scope_closed与资源CleanupScope.closed分列。phase按原API同步步骤标记，不能由actual事件串倒推phase。',
 'comparison':'精确registration集合、逐attempt/throw、原非事件检查、每返回channel和每raw notification batch、首次投影与下述固定时序同时比较。',
 'HV_boundary':['保持原createAttempt/initial install与外层replace位置','初始Error[]/首批通知断言完成后，原final dispose与repeat dispose连续同步执行，中间不加await','随后最多16个microtask turns有界drain，要求已登记item全部terminal且队列无待执行release','终态后额外dispose只读，返回[]，SDK及已终结资源次数保持'],
 'drain_bound_derivation':'HV003最多8个first-party registration，每项最多两次，7个失败项各自仅一次queued final；16 turns为2×该固定registration上界。未达terminal时失败，原Runner120s/16MiB保持。',
 'non_event_assertions':original['common_policy']['original_assertions_to_retain']+['原scope.closed/isCurrent、同scope跨阶段和failure code','callback每次throw严格等于该fixture sentinel，任何ASSERTION/替代Error均拒绝','每代正常资源一次released，SDK原对象进入一次api_returned','原final/repeat/post-terminal dispose返回快照均逐项校验']}

def reg(identifier,family,attempts,error=None,children=None,parent=None):
 return {'id':identifier,'family':family,'parent':parent,'attempts':attempts,'completion':'exhausted'if error else'released','throw_sentinels_per_attempt':[error]*attempts,'children_by_attempt':children or {}}

def sdk():return {'instance_identity':'原fixture create返回对象','calls':1,'completion':'api_returned','entered':True}

def batch(identifier,phase,trigger,errors):return {'id':identifier,'phase':phase,'trigger':trigger,'raw_sentinel_ids':errors}
for entry in proposal['entries']:
 case=entry['id'];entry['new_oracle_identity']='s049-f03-legacy-v2/'+case
 entry['scope_delta']=None
 if case.startswith('G2OWN'):
  old=entry['original_oracle'];family='bad'if case=='G2OWN-022'else'setup';identifier=family+'-1';ret=old['oracle']['cleanup_error_ids']
  regs=[reg(identifier,family,2,family)]
  if case=='G2OWN-022':regs.append(reg('new-1','new',1,parent={'api':'original replace:key:new'}))
  current={'outcome':old['oracle']['outcome'],'result_cleanup_errors':[]if case=='G2OWN-022'else ret,'primary_error_identity':old['oracle']['primary_error_identity'],'failure_code':'G2_RENDER_ATTEMPT_FAILED'if case=='G2OWN-021'else None,'originalError_equals_cause_equals_primary':case=='G2OWN-021','operation_returns':{'add:key:bad':[],'replace:key:new':['bad'],'dispose':[]}if case=='G2OWN-022'else{},'raw_notifications':[batch('B0','original_release_return','initial error aggregation',[family])],'late_notifications':[],'reporter_throw_sentinel':'notify'if case=='G2OWN-023'else None,'registrations':regs,'SDK':sdk(),'terminal':{'outer_scope_closed':True,'all_items_terminal':True,'queued_release_count':0,'retained_release_callbacks':0,'public_instance_identity':'原T/对象'},'original_first_attempt_projection':old['oracle']['events'],'callback_multiplicity':{'cleanup:'+family:2,'destroy':1,'notify:'+family:1,**({'cleanup:new':1}if case=='G2OWN-022'else{})},'retry_phase':'原下一次dispose或唯一微任务最终轮，按原步骤触发；逐item attempt2标记，禁止字符串去重','throw_identity_rule':{identifier:[family,family]},'normal_resource_once':['new-1']if case=='G2OWN-022'else[]}
  current['post_terminal_dispose_return']=[]
  current['projection_selector']={'registration_ids':[identifier]+(['new-1']if case=='G2OWN-022'else[]),'attempt':1,'include':['SDK enter','initial raw notification'],'late_registrations':[]}
  current['fixed_callback_events_under_original_steps']=['cleanup:bad','notify:bad','cleanup:bad','cleanup:new','destroy']if case=='G2OWN-022'else['cleanup:setup','destroy','notify:setup','cleanup:setup']
  current['fixed_callback_phase_ledger']=[{'registration':identifier,'attempt':1,'phase':'replace_open'},{'notification':'B0','phase':'replace_report_open'},{'registration':identifier,'attempt':2,'phase':'final_dispose_closed'},{'registration':'new-1','attempt':1,'phase':'final_dispose_closed'},{'registration':'SDK','attempt':1,'phase':'final_dispose_closed'}]if case=='G2OWN-022'else[{'registration':identifier,'attempt':1,'phase':'attempt_release_initial'},{'registration':'SDK','attempt':1,'phase':'attempt_release_initial'},{'notification':'B0','phase':'release_error_report'},{'registration':identifier,'attempt':2,'phase':'queued_final_before_result_observation'}]
  entry['proposed_current']=current
  entry['closed_late_nested_returns']=[]
  entry['minimal_counterexamples']+=['将G2OWN022 replace的bad错误并入已经返回的ready结果','丢new-1或重复成功资源','将Enotify写入raw batch，或返回中漏Enotify']
  continue
 hv003=case=='HV001-003';setup=case=='HV001-010';reporter=case=='HV001-008'
 regs=[reg('old-1','old',2 if hv003 else 1,'old'if hv003 else None,{'1':['inner-1'],**({'2':['inner-2']}if hv003 else{})},parent={'api':'initial install'}),reg('inner-1','inner',2,'inner',{'1':['deep-1'],'2':['deep-3']}if hv003 else{},parent={'registration':'old-1','attempt':1}),reg('outer-1','outer',1,parent={'api':'initial outer replace'})]
 nested=[{'argument':'old-1','outer_scope':'open','returns':[]},{'argument':'inner-1','outer_scope':'open','returns':[]}]
 notifications=[batch('B0','initial_setup'if setup else'initial_open','initial outer replace',['old','inner','deep']if hv003 else['inner'])]
 closed_returns=[];events=['old','inner','inner','outer','destroy']
 if hv003:
  regs += [reg('inner-2','inner',2,'inner',{'1':['deep-2'],'2':['deep-4']},parent={'registration':'old-1','attempt':2}),reg('deep-1','deep',2,'deep',parent={'registration':'inner-1','attempt':1}),reg('deep-2','deep',2,'deep',parent={'registration':'inner-2','attempt':1}),reg('deep-3','deep',2,'deep',parent={'registration':'inner-1','attempt':2}),reg('deep-4','deep',2,'deep',parent={'registration':'inner-2','attempt':2})]
  nested += [{'argument':'deep-1','outer_scope':'open','returns':[]},{'argument':'deep-2','outer_scope':'closed','returns':['deep']},{'argument':'inner-2','outer_scope':'closed','returns':['inner']},{'argument':'deep-3','outer_scope':'closed','returns':['deep']},{'argument':'deep-4','outer_scope':'closed','returns':['deep']}]
  closed_returns=[{'argument':x['argument'],'returns':x['returns']}for x in nested if x['outer_scope']=='closed']
  notifications += [batch('B1','final_dispose_closed','deep-2 initial invocation',['deep']),batch('B2','final_dispose_closed','inner-2 initial invocation completed',['inner']),batch('B3','final_dispose_closed','deep-3 initial invocation',['deep']),batch('B4','repeat_dispose_closed','deep-4 initial invocation',['deep'])]
  events=['old','inner','deep','old','inner','deep','inner','deep','deep','outer','destroy','inner','deep','deep','deep','deep']
 current={'outcome':'ready','initial_outer_replace_return':['old','inner','deep']if hv003 else(['inner','notify']if reporter else['inner']),'result_cleanup_errors':['inner']if setup else[],'initial_raw_notifications':notifications[:1],'all_raw_notifications':notifications,'raw_notification_count':5 if hv003 else 1,'late_notifications':notifications[1:],'reporter_throw_sentinel':'notify'if reporter else None,'nested_returns_in_completion_order':nested,'closed_late_nested_returns':closed_returns,'final_dispose_return':[],'repeat_dispose_return':[],'post_terminal_dispose_return':[],'registrations':regs,'aggregate_callback_calls':{'old':2,'inner':4,'deep':8,'outer':1,'destroy':1}if hv003 else{'old':1,'inner':2,'outer':1,'destroy':1},'SDK':sdk(),'normal_resource_once':['outer-1']if hv003 else['old-1','outer-1'],'terminal':{'outer_scope_closed':True,'all_items_terminal':True,'queued_release_count':0,'retained_release_callbacks':0,'public_instance_identity':'原T/对象'},'original_first_attempt_projection':['old','inner','deep','outer','destroy']if hv003 else['old','inner','outer','destroy'],'fixed_callback_events_under_original_steps':events,'equivalent_interleavings':[],'initial_vs_terminal_boundary':'固定原同步API顺序与FIFO microtask，保持原首轮断言及同步final/repeat dispose后才drain。HV010 setup内的原await允许inner attempt2在ready返回前执行。','nested_return_assertion':'按上述各调用的完成序号/outer_scope/原sentinel数组严格校验，open初始[]保持，closed throwing新登记核其原Error[]，callback动作和最终fixture throw保持。'}
 if hv003:
  current['fixed_callback_phase_ledger']=[{'registration':identifier,'attempt':attempt,'phase':phase}for identifier,attempt,phase in [('old-1',1,'initial_open'),('inner-1',1,'initial_open'),('deep-1',1,'initial_open'),('old-1',2,'final_dispose_closed'),('inner-2',1,'final_dispose_closed'),('deep-2',1,'final_dispose_closed'),('inner-1',2,'final_dispose_closed'),('deep-3',1,'final_dispose_closed'),('deep-1',2,'final_dispose_closed'),('outer-1',1,'final_dispose_closed'),('SDK',1,'final_dispose_closed'),('inner-2',2,'repeat_dispose_closed'),('deep-4',1,'repeat_dispose_closed'),('deep-2',2,'repeat_dispose_closed'),('deep-3',2,'repeat_dispose_closed'),('deep-4',2,'microtask_final')]]
 else:current['inner_retry_outer_phase']='open/attempt_await_before_ready'if setup else'closed/final_dispose'
 current['projection_selector']={'registration_ids':['old-1','inner-1']+(['deep-1']if hv003 else[])+['outer-1'],'attempt':1,'include':['SDK enter'],'late_registration_channel':'所有额外closed registration在精确graph、完整callback串、逐attempt、nested返回及notification ledger中另行全量比较。原旧首轮投影取原initial lineage，禁止字符串去重。'}
 entry['proposed_current']=current
 entry['derivation']+=['本r002依据集中独立语义意见封闭返回/通知/phase数据，原actual不参与expected生成。每次callback throw均须是原fixture sentinel。']
 entry['minimal_counterexamples']+=['只保firstError却允许retry抛ASSERTION或替代Error','把无late的HV002/008/010添加late batch','HV010丢失setup阶段result.cleanupErrors','HV003少任何七项nested返回、五批通知或八个registration','HV003通过按同sentinel对象去重合并晚到通知']
proposal['required_negative_controls']=['删除任何第二轮','单项attempt超过2或已released再次执行','SDK进入第二次','替换首错或任一后续throw sentinel','删除/重排返回Error[]或raw notification batch','把reporter Error混入raw batch或从返回丢弃','按事件字符串/函数/key/同Error对象合并registration','HV003 closed返回一律[]','HV003丢一代deep或错误父attempt','HV010 ready结果改[]','终态仍retained release/queued却报完成']
proposal['review_dispositions']=[{'finding':identifier,'state':'candidate_revised_pending_delta','evidence':'observer_contract与逐case完整数据'}for identifier in ['S049-LP-F01','S049-LP-F02','S049-LP-F03','S049-LP-N01']]
proposal['next']='root固定r002后短Delta审查，再给两原测试入口匹配准入。当前生产与两原helper/reentrant均只读。'
(out/'legacy-policy-proposal-r002.json').write_text(json.dumps(proposal,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'cases':len(proposal['entries']),'sha256':sha((out/'legacy-policy-proposal-r002.json').read_bytes())}))
