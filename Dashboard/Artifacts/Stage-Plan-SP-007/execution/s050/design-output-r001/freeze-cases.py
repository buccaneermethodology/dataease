import copy, hashlib, itertools, json, pathlib
root=pathlib.Path.cwd()
out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-output-r001'
session=out.parent
feature=root/'Dashboard/Artifacts/DT_DM-478391\u00a0【2026年8月】仪表盘-功能优化合集/S02-F01'
sha=lambda b:hashlib.sha256(b).hexdigest()
def save(p,v): p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def clone(v): return copy.deepcopy(v)
files={'ordinary':'QueryProductAdapterFixtures-r003.json','single':'QuerySingleSelectRebuildFixtures-r001.json','default':'QuerySingleSelectDefaultRebuildFixtures-r003.json','carrier':'QuerySingleSelectCarrierFixtures-r001.json','target':'QueryProductRebuildFixtures-r008.json'}
base={k:json.loads((feature/v).read_text())['cases'][0] for k,v in files.items()}
fixtures=[];cases=[]
def add(cid,module,inp,expected,cr,purpose,representation=None):
 f={'id':'FX-'+cid,'input':inp,'expected':expected,'representation':representation or []}
 fixtures.append(f)
 cases.append({'id':cid,'module':module,'cr_ids':cr,'qac_ids':['QAC-05','QAC-06'] if 'CR-12' in cr else ['QAC-05'],'fixture_id':f['id'],'fixture_sha256':sha(json.dumps(f,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()),'purpose':purpose,'observer':'真实导出函数完整结果、输入不变、输出引用与原型','oracle_source':{'path':str((feature/files[module]).relative_to(root)),'case_id':base[module]['id']},'contract_verdict':'valid','execution_status':'NOT_RUN','expected_fingerprint':'exact-result-and-invariants'})
for module in ['ordinary','single','default']:
 b=base[module]
 for fields,map_on,refs,supported,plan_ok in itertools.product([0,1],repeat=5):
  inp=clone(b['input']);c=inp['source']['propValue'][0];p=inp['referencePlan']['conditions'][0]
  if not fields:c['checkedFields']=[]
  if not map_on:c['checkedFieldsMap']={}
  if not refs:p['targetRefs']=[]
  if not supported:c['field']['type']='INT'
  if not plan_ok:p['datasetId']='different-dataset'
  reason='UNSUPPORTED_SHAPE' if not supported or not(fields and map_on) else ('PLAN_MISMATCH' if not refs or not plan_ok else None)
  expected={'ok':False,'reason':reason} if reason else clone(b['expected'])
  add(f'S050-EMPTY-{module}-F{fields}M{map_on}R{refs}S{supported}P{plan_ok}',module,inp,expected,['CR-08','CR-12'],f'关联字段/映射/计划引用为{fields}/{map_on}/{refs}，字段支持{supported}，计划身份匹配{plan_ok}，按原非空与错误优先顺序判定')
 # Stable positive and single-value counterexample for object comparison.
 for variant in ['reordered','value-change','extra-key']:
  inp=clone(b['input']);t=inp['source']['propValue'][0]['timeRange']
  inp['source']['propValue'][0]['timeRange']=dict(reversed(list(t.items())))
  expected=clone(b['expected'])
  if variant=='value-change':inp['source']['propValue'][0]['timeRange']['timeNum']=1;expected={'ok':False,'reason':'UNSUPPORTED_SHAPE'}
  if variant=='extra-key':inp['source']['propValue'][0]['timeRange']['unknown']=0;expected={'ok':False,'reason':'UNSUPPORTED_FIELD'}
  add(f'S050-STRUCT-{module}-{variant}',module,inp,expected,['CR-09','CR-12'],'相同timeRange对象仅换键序允许，值差异或多键依原合同拒绝')
 for key in ['__proto__','constructor','prototype']:
  inp=clone(b['input']);c=inp['source']['propValue'][0];p=inp['referencePlan']['conditions'][0]
  c['checkedFields']=[key];c['checkedFieldsMap']={key:c['field']['id']}
  # Change source component identity only. Plan and expected target identity stay fixed.
  add(f'S050-CLONE-{module}-{key}',module,inp,clone(b['expected']),['CR-10','CR-12'],'合法自有特殊组件ID，经完整重建后保持原目标输出且输入不变')
 for kind in ['getter','symbol','sparse-array','undefined','cycle','null-prototype']:
  inp=clone(b['input']);expected=clone(b['expected']) if kind=='null-prototype' else {'ok':False,'reason':'INVALID_INPUT'}
  add(f'S050-JSON-{module}-{kind}',module,inp,expected,['CR-09','CR-12'],'保持既有JSON边界，getter零调用；null原型按现有三重建器域接受并输出普通数据对象',[{'kind':kind,'path':['source','propValue',0]}])
 for stage in ['field-before-shape','shape-before-plan','plan-before-directory']:
  inp=clone(b['input']);c=inp['source']['propValue'][0]
  if stage=='field-before-shape':del c['displayId'];c['field']['type']='INT';reason='UNSUPPORTED_FIELD'
  elif stage=='shape-before-plan':c['field']['type']='INT';inp['referencePlan']={};reason='UNSUPPORTED_SHAPE'
  else:inp['referencePlan']={};inp['targetComponents']=[];reason='PLAN_MISMATCH'
  add(f'S050-ORDER-{module}-{stage}',module,inp,{'ok':False,'reason':reason},['CR-08','CR-12'],'双故障保原有意义拒绝顺序')
# Carrier values and target ref inputs are complete JSON with own keys after JSON.parse.
for module in ['carrier','target']:
 for key in ['__proto__','constructor','prototype']:
  inp=clone(base[module]['input']);expected=clone(base[module]['expected'])
  source=inp if module=='carrier' else inp['source'];c=source['propValue'][0]
  c['checkedFields']=[key];c['checkedFieldsMap']={key:c['field']['id']}
  if module=='carrier':
   for mode in ['design','runtime']:
    ec=expected['value'][mode]['propValue'][0];ec['checkedFields']=[key];ec['checkedFieldsMap']={key:c['field']['id']}
  add(f'S050-CLONE-{module}-source-{key}',module,inp,expected,['CR-10'],'保合法自有组件ID及普通对象原型，design/runtime/input任意可变对象两两独立')
  if module=='target':
   inp=clone(base[module]['input']);expected=clone(base[module]['expected']);p=inp['referencePlan']['conditions'][0]
   old=p['targetRefs'][0]['componentId'];p['targetRefs'][0]['componentId']=key
   for target in inp['targetComponents']:
    if target['componentId']==old:target['componentId']=key
   for mode in ['design','runtime']:
    ec=expected['value'][mode]['propValue'][0];ec['checkedFields']=[key];ec['checkedFieldsMap']={key:p['fieldId']}
   add(f'S050-CLONE-target-destination-{key}',module,inp,expected,['CR-10'],'真实target重绑路径保目标特殊键并保持两份载体独立')
 for fields,map_on in itertools.product([0,1],repeat=2):
  inp=clone(base[module]['input']);source=inp if module=='carrier' else inp['source'];c=source['propValue'][0]
  if not fields:c['checkedFields']=[]
  if not map_on:c['checkedFieldsMap']={}
  expected=clone(base[module]['expected']) if fields and map_on else {'ok':False,'reason':'UNSUPPORTED_SHAPE'}
  if module=='target' and not(fields and map_on):expected['stage']='QCARRIER'
  add(f'S050-CARRIER-{module}-F{fields}M{map_on}',module,inp,expected,['CR-08','CR-10'],'相邻carrier原非空合同及target透传stage保持')
# Array order must be visible on a public supported path.
b=base['default'];inp=clone(b['input']);expected=clone(b['expected'])
for root_value in [inp['source'],expected['value']]:
 root_value['propValue'][0]['defaultMapValue']=['B','A','B'];root_value['propValue'][0]['mapValue']=['Z','Y']
add('S050-ARRAY-default-ordered','default',inp,expected,['CR-09','CR-12'],'默认复制合法字符串数组的顺序及重复保持')
# Four-object stable links and machine inputs for later real-SFC trace harness.
traces=[]
def trace(cid,events,expect,domain='intersection',purpose=''):
 traces.append({'id':cid,'cr_ids':['CR-16'],'qac_ids':['QAC-06'],'scenario_id':'S050-SC-ASYNC','behavior_id':'S050-B-ASYNC','task_id':'DE-EXEC-S050','connection_ids':['S050-C-SFC-ENUM','S050-C-MODEL-DIFF'],'domain':domain,'given':{'selectValue':'A','options':['A','B'],'designDefault':'A','supported_configuration':True},'events':events,'expected':expect,'purpose':purpose,'oracle':'冻结字面结果同时约束真实SFC和独立pure-model，共享域逐事件差异；域外仅观测组件适配且独立断言','execution_status':'NOT_RUN'})
prefix=[{'event':'bootstrap-enum','values':['A','B']},{'event':'refresh','request':'r1'},{'event':'pick','value':'C'}]
for suffix,values,validity in [('contains',['A','C','X'],'valid'),('missing',['A','X'],'invalid'),('failure',None,'unverified')]:
 events=clone(prefix)+[{'event':'resolve','request':'r1','values':['A','X']},{'event':'resolve' if values is not None else 'reject','request':'verification','values':values}]
 trace('S050-ASYNC-'+suffix,events,{'selectValue':'C','validity':validity,'options':values or ['A','B'],'loading':False,'verification_requests':1,'designDefault':'A','response_query_refreshes':0,'response_runtime_writes':0},purpose='用户在枚举飞行中选C，核对后保留C并反映选项有效性')
trace('S050-ASYNC-initial-contains',clone(prefix)+[{'event':'resolve','request':'r1','values':['A','C']}],{'selectValue':'C','validity':'valid','options':['A','C'],'loading':False,'verification_requests':0,'designDefault':'A','response_query_refreshes':0,'response_runtime_writes':0})
trace('S050-ASYNC-initial-failure',clone(prefix)+[{'event':'reject','request':'r1'}],{'selectValue':'C','validity':'unverified','options':['A','B'],'loading':False,'verification_requests':0,'designDefault':'A','response_query_refreshes':0,'response_runtime_writes':0})
for response in ['success','failure']:
 for invalidation in ['repeat-refresh','clear','owner-close','unmount','config-replace','condition-id-change','field-change','display-change','sort-change','dataset-filter-change','runtime-change-during-verification','lifecycle-denied']:
  trace('S050-ASYNC-'+invalidation+'-'+response,clone(prefix)+[{'event':'resolve','request':'r1','values':['A','X']},{'event':invalidation},{'event':'resolve' if response=='success' else 'reject','request':'verification','values':['A','C']}],{'stale_application':False,'late_response_changes':[],'late_response_snapshot_equals_before_delivery':True,'designDefault':'A','automatic_extra_verification_requests':0},domain='component-adapter',purpose='精确在核对进行中失效，晚到成功或失败均不得覆盖新的状态')
for flag,value in [('isConfig',True),('multiple',True),('displayFormat',1),('isMobileDataV',True),('optionValueSource',2),('isFromRemote',True),('disabledFirstItem',True),('required',True),('optionFilter',['A']),('defaultValueFirstItem',True),('fieldId',''),('waitingForUnmount',True)]:
 trace('S050-ASYNC-unsupported-'+flag,clone(prefix)+[{'event':'configure','field':flag,'value':value},{'event':'resolve','request':'r1','values':['A','C']}],{'observation_supported':False,'stale_application':False,'verification_requests':0,'legacy_contract':'沿该实际配置现有legacy/展示分支断言，不写成统一无事件'},domain='component-adapter')
trace('S050-ASYNC-duplicate-response',clone(prefix)+[{'event':'resolve','request':'r1','values':['A','X']},{'event':'resolve','request':'verification','values':['A','C']},{'event':'deliver-duplicate-transition','request':'verification'}],{'selectValue':'C','validity':'valid','loading':False,'response_settled_once':True,'verification_requests':1})
for field in ['documentEpoch','componentRaw','conditionRaw','designRevision','tokenGeneration','runtimeGeneration','requestId','selectedValue']:
 trace('S050-MODEL-identity-'+field,[{'event':'start-verification','selectedValue':'C'},{'event':'mismatch-captured','field':field},{'event':'resolve','request':'verification','values':['C']}],{'applied':False,'state_reference_same':True,'no_input_mutation':True},domain='model-only')
controls=[{'id':'S050-CTRL-MODEL','mutation':'在自有tmp pure-model verification把values.includes判定反转','must_reject':['S050-ASYNC-contains','S050-ASYNC-missing'],'execution_expected':'ok','behavior_expected':'fail'},{'id':'S050-CTRL-SFC','mutation':'在自有tmp真实Select的verification回调把found ? valid : invalid反转','must_reject':['S050-ASYNC-contains','S050-ASYNC-missing'],'execution_expected':'ok','behavior_expected':'fail'},{'id':'S050-CTRL-IDENTITY','mutation':'在自有tmp真实Select删除current request检查，仅处理核对晚到响应','must_reject':['S050-ASYNC-repeat-refresh-success','S050-ASYNC-config-replace-success'],'execution_expected':'ok','behavior_expected':'fail'},{'id':'S050-CTRL-IMPORT','mutation':'新增未声明的test:undeclared.vue import','must_reject':['harness-import'],'execution_expected':'error','behavior_expected':'not_evaluated'},{'id':'S050-CTRL-ASSERT','mutation':'fixture expected.validity单侧改错','must_reject':['S050-ASYNC-contains'],'execution_expected':'ok','behavior_expected':'fail'}]

trace('S050-ASYNC-dropdown-close',clone(prefix)+[{'event':'resolve','request':'r1','values':['A','X']},{'event':'dropdown-close'},{'event':'resolve','request':'verification','values':['A','C']}],{'selectValue':'C','validity':'valid','options':['A','C'],'loading':False,'verification_requests':1,'designDefault':'A'},domain='component-adapter',purpose='下拉失焦沿现有展示合同继续核对，区别owner关闭或卸载')
for name,configuration in [('no-default',{'defaultValueCheck':False,'defaultValue':{'absent':True}}),('optional-filter-absent',{'optionFilter':{'absent':True}}),('display-format-absent',{'displayFormat':{'absent':True}})]:
 trace('S050-ASYNC-supported-'+name,clone(prefix)+[{'event':'resolve','request':'r1','values':['A','X']},{'event':'resolve','request':'verification','values':['A','C']}],{'selectValue':'C','validity':'valid','options':['A','C'],'loading':False,'verification_requests':1,'response_query_refreshes':0,'response_runtime_writes':0},purpose='当前守卫支持的历史可缺省形态继续按同轨迹执行')
 traces[-1]['given']['configuration_overrides']=configuration
for field in ['documentEpoch','componentRaw','conditionRaw','designRevision','tokenGeneration','requestId']:
 trace('S050-MODEL-initial-identity-'+field,[{'event':'start-initial-late-selection','selectedValue':'C'},{'event':'mismatch-captured','field':field},{'event':'resolve','request':'r1','values':['C']}],{'applied':False,'state_reference_same':True,'no_input_mutation':True},domain='model-only')
tool_cases=[{'id':'S050-TOOL-equal-object-order','api':'sameJson','left':{'a':1,'b':[2,3]},'right':{'b':[2,3],'a':1},'expected':True},{'id':'S050-TOOL-array-order','api':'sameJson','left':[1,2],'right':[2,1],'expected':False},{'id':'S050-TOOL-array-duplicates','api':'sameJson','left':[1,1],'right':[1],'expected':False},{'id':'S050-TOOL-value-change','api':'sameJson','left':{'a':1},'right':{'a':2},'expected':False},{'id':'S050-TOOL-type-difference','api':'sameJson','left':1,'right':'1','expected':False},{'id':'S050-TOOL-array-object','api':'sameJson','left':[],'right':{},'expected':False},{'id':'S050-TOOL-special-key-clone','api':'cloneJson','input':{'__proto__':{'nested':['A']},'constructor':'x','prototype':'y'},'expected':{'__proto__':{'nested':['A']},'constructor':'x','prototype':'y'},'assertions':['own __proto__ key exists','all output prototypes ordinary','input/output every mutable object detached','output nested mutation does not affect input']}]

package={'schema_version':'de_quality_s050_cases_v1','session_id':'DE-EXEC-S050','status':'冻结候选待独立预审','authority_ref':'design-intake-r001.md','scope_ids':['CR-08','CR-09','CR-10','CR-12','CR-16','QAC-05','QAC-06'],'fixtures_ref':'design-output-r001/fixtures-r001.json','fixture_resolution':{'schema':'de_quality_s050_fixtures_v1','identity':'fixture id精确唯一，canonical JSON utf8 sort_keys=true separators逗号冒号 SHA256，不从actual生成expected','representation':'input经JSON.parse后逐条representation构造，getter对condition.name建立enumerable getter并计数，symbol加symbol自有键，sparse-array将source.cascade替换为含hole数组，undefined加condition.name=undefined，cycle加condition.self=condition，null-prototype对condition用Object.assign(Object.create(null),condition)替换。getter预期零调用','failure':'缺fixture/摘要变化/未知representation/import=execution error，禁止记语义RED'},'invariants':['失败精确ok/reason或stage且无value/partial','输入深度不变','成功结果任意可变对象不与input共享；design/runtime两两不共享','普通JSON输出Object.prototype，数组Array.prototype，合法特殊自有键保留','rebuild输出支持域、缺键、数组顺序重复以及拒绝优先级保持'],'cases':cases,'async_traces':traces,'tool_cases':tool_cases,'controls':controls,'forbidden_collapses':['环境或import错误当可信RED','改expected/旧fixture使GREEN','模型与组件调用同一转移后相等当独立oracle','把已存在相似代码直接算重构收益','纯helper结果替代carrier/Select真实调用','组件隔离结果等同浏览器/后端/权限或Goal完成'],'goal_state_preserved':{'closed_CR':14,'closed_QAC':['QAC-02','QAC-04'],'goal_status':'active'}}


integration=[]
for kind in ['special-key','empty-fields']:
 carrier_input=clone(base['carrier']['input']);carrier_expected=clone(base['carrier']['expected'])
 condition=carrier_input['propValue'][0]
 outer=[{'id':'query-outer','component':'VQuery','innerType':'VQuery','propValue':[],'cascade':[]}]
 if kind=='special-key':
  condition['checkedFields']=['__proto__'];condition['checkedFieldsMap']={'__proto__':condition['field']['id']}
  for mode in ['design','runtime']:
   ec=carrier_expected['value'][mode]['propValue'][0];ec['checkedFields']=['__proto__'];ec['checkedFieldsMap']={'__proto__':condition['field']['id']}
  expected={'ok':True,'value':{'revision':1,'commitId':'commit-1','designRoot':[dict(outer[0],**carrier_expected['value']['design'])],'runtimeRoot':[dict(outer[0],**carrier_expected['value']['runtime'])]}}
 else:
  condition['checkedFields']=[];condition['checkedFieldsMap']={};expected={'ok':False,'reason':'UNSUPPORTED_SHAPE'}
 integration.append({'id':'S050-INTEGRATION-session-'+kind,'api':'prepareConfirmation','input':{'queryRoot':carrier_input,'outerRoot':outer,'componentId':'query-outer','revision':1,'expectedRevision':1,'commitId':'commit-1'},'expected':expected,'cr_ids':['CR-08','CR-10'],'connection_id':'S050-C-CARRIER-SESSION','oracle_source':{'path':str((feature/files['carrier']).relative_to(root)),'case_id':base['carrier']['id']},'execution_status':'NOT_RUN'})
payload_fixture=feature/'QuerySingleSelectQueryPayloadFixtures-r001.json'
payload=clone(json.loads(payload_fixture.read_text())['cases'][0])
for kind in ['destination-special-key','empty-fields']:
 inp=clone(payload['input']);expected=clone(payload['expected']);rebuild=inp['rebuildInput'];c=rebuild['source']['propValue'][0]
 if kind=='destination-special-key':
  planned=rebuild['referencePlan']['conditions'][0];old=planned['targetRefs'][0]['componentId'];planned['targetRefs'][0]['componentId']='__proto__'
  for item in rebuild['targetComponents']:
   if item['componentId']==old:item['componentId']='__proto__'
  for mode in ['designPayload','runtimePayload']:
   ec=expected['value'][mode]['propValue'][0];ec['checkedFields']=['__proto__'];ec['checkedFieldsMap']={'__proto__':planned['fieldId']}
 else:
  c['checkedFields']=[];c['checkedFieldsMap']={};expected={'ok':False,'stage':'QTARGET','cause':{'stage':'QCARRIER','reason':'UNSUPPORTED_SHAPE'}}
 integration.append({'id':'S050-INTEGRATION-payload-'+kind,'api':'prepareSingleSelectQueryPayload','input':inp,'expected':expected,'cr_ids':['CR-08','CR-10'],'connection_id':'S050-C-CARRIER-SESSION','oracle_source':{'path':str(payload_fixture.relative_to(root)),'case_id':payload['id']},'execution_status':'NOT_RUN'})
package['integration_cases']=integration

package['async_fixture']={
 'id':'S050-ASYNC-FX-r001',
 'component_config':{'id':'q1','field':{'id':'f-name'},'displayId':'f-label','sort':'asc','sortId':'','resultMode':0,'defaultValue':'A','selectValue':'A','defaultValueCheck':True,'optionValueSource':1,'multiple':False,'required':False,'optionFilter':[],'defaultValueFirstItem':False,'displayFormat':0,'displayType':'0','showEmpty':False,'checkedFields':[],'checkedFieldsMap':{},'valueSource':[],'mapValue':[],'defaultMapValue':[],'dataset':{'id':'d1'}},
 'component_injections':{'unmount-select':[],'query-lifecycle-allowed':True,'isConfig':False,'isMobile':False,'dvInfo.type':'','cascade-list':[[{'datasetId':'ds--q1--f-name','selectValue':['initial-map'],'currentSelectValue':['initial-map']}]]},
 'rows_rule':"each value V => {'f-name': V+'-code', 'f-label': V}; response model values由fixture同一V数组独立建立，不从组件options反读",
 'model_reference_pool':{'component-current':{'component':'query-1'},'condition-current':{'condition':'q1'},'component-other':{'component':'query-1'},'condition-other':{'condition':'q1'}},
 'model_state_at_initial_response':{'identity':{'documentEpoch':'doc-1','componentRaw':{'ref':'component-current'},'conditionRaw':{'ref':'condition-current'},'designRevision':1,'tokenGeneration':1,'runtimeGeneration':2,'requestId':2},'selectedValue':'C','validity':'pending','options':['A','B'],'loading':True,'design':{'defaultValue':'A','datasetId':'d1'},'effects':{'enumRequestsStarted':1,'enumResponsesSettled':0,'queryRefreshes':0,'runtimeWrites':0}},
 'model_captured_initial':{'documentEpoch':'doc-1','componentRaw':{'ref':'component-current'},'conditionRaw':{'ref':'condition-current'},'designRevision':1,'tokenGeneration':1,'runtimeGeneration':1,'requestId':2,'selectedValue':'A'},
 'identity_projection':'组件request私有对象仅作为actual观察。模型captured初始及核对输入按本fixture/事件独立构造，核对captured固定requestId=3,runtimeGeneration=2,selectedValue=C，其余保初始身份。不可取组件actual的configRaw/requestInputKey/generation喂给模型。',
 'mutation_rule':'model-only mismatch-captured字符串替different、数字+1、raw引用替pool other、selectedValue替D。每次只有指定轴不同；initial不检查runtimeGeneration/selectedValue，verification检查全部8轴。'
}
package['async_event_resolution']={
 'bootstrap-enum':'挂载真实SFC，350ms后取得初始请求，送[A,B]，排空Promise与nextTick。不得直接设置内部options。',
 'refresh':'对config.checkedFieldsMap添加自有preload=true，350ms并nextTick；必须新增一次enumValueObj调用r1。',
 'pick':'通过挂载ElSelectV2的update:modelValue与change事件选择C，排空nextTick。初始响应到达前选择变化。',
 'resolve/reject':'只操作对应deferred请求的Promise，等待两轮微任务与nextTick。模型接收fixture同值数组或error=network，不读取SFC响应处理结果。',
 'repeat-refresh':'pending verification时变更checkedFieldsMap.repeated=true并等待350ms，产生新initial请求r3。先保r3未settled，再交付旧verification。',
 'clear':'经真实ElSelectV2 change选择undefined，排空nextTick，断言selectValue未定义、mapValue=[]、loading=false后送旧响应。',
 'owner-close':'query-lifecycle-allowed注入函数改为false以模拟owner关闭，保持组件挂载以观察晚到结果屏障；真实离开时再卸载。',
 'lifecycle-denied':'单独翻转同一注入许可，旧核对响应无应用，模型用tokenGeneration错配对应，domain仍标组件适配。',
 'unmount':'app.unmount执行真实onBeforeUnmount/onUnmounted后再结算deferred；观察外部config、请求、注入回调计数，禁止读已销毁VNode作UI结论。',
 'config-replace':'父组件reactive config引用替成同值新对象，排空同步watch和nextTick，保旧config/新config各快照，再送旧响应。',
 'condition-id-change':'config.id=q2，排空init/watch及350ms，再送旧响应。',
 'field-change':'config.field.id=f-name-next，350ms并nextTick，保新枚举pending。',
 'display-change':'config.displayId=f-label-next，350ms并nextTick，保新枚举pending。',
 'sort-change':'config.sort=desc，350ms并nextTick，保新枚举pending。',
 'dataset-filter-change':'cascade-list.currentSelectValue换[new-map]，调用真实已登记q1-select回调以触发getOptionFromCascade，排空watch/350ms。',
 'runtime-change-during-verification':'ElSelectV2选择D并nextTick，保D及本次主动选择触发的合法回调，旧核对不能写回C。',
 'dropdown-close':'调用实际已登记componentClick回调使选择器blur，只模拟下拉失焦，owner许可仍true，随后核对正常应用。',
 'configure':'props.isConfig走父props；isMobileDataV走dvInfo.type=dataV+isMobile边界true；isFromRemote走q1-select真实回调；disabledFirstItem走config.defaultValueFirstItem=true；waitingForUnmount在注入unmount-select加入q1；fieldId写config.field.id；其余键写config同名属性。每次真实watch/nextTick后冻结旧响应前观察快照。',
 'deliver-duplicate-transition':'SFC同一deferred Promise再次resolve，无新请求/写入；pure-model对第一次结果state再次调用相同verification捕获，applied=false。',
 'domain_boundary':'intersection仅比较late selection子协议的selectedValue/validity/去掉disabled占位的options/loading/design default/响应阶段请求和写入增量。component-adapter以字面值和旧响应前后no-op关系判定，model-only仅原模型合同，不虚构所有域相同。',
 'late_response_snapshot':'由冻结事件预期定义关系before-delivery===after-delivery，投影涵盖selected/default/map/cascade/options/loading、request总数、queryDataForId/isConfirmSearch/setCascadeDefault/eventBus回调增量。该关系是原stale无副作用oracle，before仅提供保持基线。'
}

save(out/'fixtures-r001.json',{'schema_version':'de_quality_s050_fixtures_v1','provenance':'历史冻结基准input/expected的精确派生，原件SHA另见source-trace；预期按原合同及用户AC冻结，未调用生产函数生成预期','fixtures':fixtures})
package['fixtures_sha256']=sha((out/'fixtures-r001.json').read_bytes());save(session/'cases-r001.json',package)
print(json.dumps({'cases':len(cases),'async_traces':len(traces),'controls':len(controls),'fixture_bytes':(out/'fixtures-r001.json').stat().st_size,'cases_sha256':sha((session/'cases-r001.json').read_bytes())},ensure_ascii=False))
