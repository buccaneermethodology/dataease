"""Design数据生成：核当前源，冻结纯数据fixture/oracle；不实现新维护工具。"""
from pathlib import Path
import base64,collections,copy,hashlib,json,re,struct,zlib

ROOT=Path(__file__).resolve().parents[6];OUT=Path(__file__).parent;S052=OUT.parent
OLD=OUT.with_name('design-output-r001');MVP=next((ROOT/'Dashboard/Artifacts').glob('DT_DM-478391*/S02-F01/MVP-20261027'))
def clone(v):return copy.deepcopy(v)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ref(p):return {'path':str(p.relative_to(ROOT)),'sha256':sha(p),'serialization':'raw_bytes'}
def dump(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def text(v):return {'encoding':'utf8','content':v if isinstance(v,str) else json.dumps(v,ensure_ascii=False,sort_keys=True,indent=2)+'\n'}
def binary(v):return {'encoding':'base64','content':base64.b64encode(v).decode()}
oldcases=json.loads((S052/'cases-r001.json').read_text());oldplans=json.loads((OLD/'scenario-plans-r001.json').read_text())['plans']
inventory=json.loads((OLD/'source-disposition-r001.json').read_text())
area_evidence=MVP/'evidence/AreaMissingColumns-events-r008.json';area=json.loads(area_evidence.read_text())
TREE={v:clone(area['copied']['clipboard']['tree']) for v in ('200','300','500','999')}
for value,tree in TREE.items():tree['items'][0]['value']=value
IDS={'source500':'7520741153101058048','source200':'7521402539875504128','target':'7520752064427724800','picture':'7521406441329004544','dataset':'1312472054565572608','resource':'1312476889213964288'}
roles=['read-source','read-dataset','edit-target']
CATALOG={}
for plan in oldplans:
    raw=(ROOT/plan['source_ref']['path']).read_text()
    found=re.search(r'const axisConfiguration = (\{[^\n]+\})',raw)
    if found:
        for axis in json.loads(found.group(1))['axes']:
            for field in axis['fields']:CATALOG[field['name']]=field
numeric_refs=[];numeric={}
for kind in ['Gauge','Liquid']:
    file=MVP/f'evidence/NumericRange{kind}-events-r001.json';numeric_refs.append(ref(file));value=json.loads(file.read_text());n=[]
    for index,event in enumerate(value['wire']):
        if not event['path'].endswith('getData'):continue
        q=json.loads(event['request']);body=json.loads(event['body']);data=body.get('data',{}).get('data',{})
        if q.get('type') not in ('gauge','liquid'):continue
        n.append({'wire_index':index,'threshold':q['customFilter']['items'][0]['value'],'tableRow':data['tableRow'],'series':data['series']})
        for f in data['sourceFields']+data.get('fields',[]):
            CATALOG.setdefault(f['originName'],{k:f[k] for k in ['id','name','dataeaseName','deType']})
    numeric[kind.lower()]=n
CATALOG['amount']['summary']='sum'
def tree_date():
    tree=clone(TREE['200']);leaf=tree['items'][0];leaf.update(fieldId='1793083721147',value='2024/03/15',filterTypeTime='dateValue',timeType='date',term='gt');return tree
def descriptor(tree,revision=1):
    # ownKeys/undefinedPaths取实际历史投影；本fixture无额外undefined，不伪造内部Store全貌。
    d=clone(area['copied']['clipboard']);d.update(tree=clone(tree),tableId=IDS['dataset'],createdAt=100,revision=revision);return d
def diag(tree,clipboard=None,operation=0,outcome=None):
    return {'fieldsReady':True,'source':descriptor(tree),'clipboard':clone(clipboard),'copyReason':None if tree['items'] else 'empty_source','pasteReason':None if clipboard else 'clipboard_empty','permissions':{r:'allow' for r in roles},'session':{'identityEpoch':1,'editSessionId':1},'queryObservation':None if not operation else {'operationId':operation,'targetId':IDS['target'],'outcome':outcome}}

plans=[];direction_audit=[]
for old in oldplans:
    sid=old['scenario_id'];source=ROOT/old['source_ref']['path'];raw=source.read_text();lines=raw.splitlines()
    if sha(source)!=old['source_ref']['sha256']:raise RuntimeError('SOURCE_DRIFT:'+sid)
    plan={'scenario_id':sid,'source_ref':ref(source),'all_revision_refs':old['all_revision_refs'],'fixture_id':sid+'-owned-v2','evidence_layer':'synthetic Page/HTTP能力适配域；真实维护driver将执行固定UI动作；非产品浏览器','origin':'http://127.0.0.1:7070','ids':clone(IDS),'field_catalog':clone(CATALOG),'initial_diagnostic_open':False,'permissions_layer':'dev_stub','borrowed_page':True,'timeout_ms':40000,'source_proofs':[], 'ui_action_source_lines':[]}
    for i,line in enumerate(lines,1):
        if 'await ' in line and any(t in line for t in ['page.','select(','dragField(','clearAxis(','nativeEdit(','normalSave(','update(','s02']):
            # region主动停止后的动作不进入可达plan。
            if sid!='OBS-MAP-REGION-PROBE' or i<235 or i>=307:plan['ui_action_source_lines'].append({'line':i,'quote':line})
    found=re.search(r'const axisConfiguration = (\{[^\n]+\})',raw)
    if found:axes=json.loads(found.group(1))
    elif 'const areaRequestValid' in raw:
        part=raw[raw.index('const areaRequestValid'):raw.index('const visibleCanvas')];axes={'axes':[],'clear_optional_axes':['xAxisExt','extStack','yAxisExt','drillFields']}
        for name,fid in re.findall(r"String\(q\.(\w+)\[0\]\.id\) === '(\d+)'",part):
            field=next(clone(v) for v in CATALOG.values() if v['id']==fid)
            if name=='yAxis':field['summary']='sum'
            label=next((label for fname,label in re.findall(r"await dragField\('([^']+)', '([^']+)'",raw) if fname==field['name']),field['name'])
            axes['axes'].append({'axis':name,'ui_name':label,'fields':[field]})
        if '!q.yAxis?.length' in part:axes['clear_optional_axes'].append('yAxis')
    else:axes={'axes':[],'clear_optional_axes':[]}
    plan['axes']=axes
    if 'MISSING-COLUMNS' in sid:
        baseline=re.search(r"assertTree\(r\.baseline, '(\d+)'",raw).group(1);copied=re.search(r"assertTree\(r\.sourceBeforeCopy, '(\d+)'",raw).group(1)
        candidate=re.search(r"const candidateResponse = matchingQuery\('(\d+)'",raw).group(1)
        reopen=re.search(r"const reopenedQuery = matchingQuery\('(\d+)'",raw).group(1)
        typ=re.search(r"q\.type === ['\"]([^'\"]+)",raw).group(1)
        if not copied==candidate==reopen:raise RuntimeError('SOURCE_DIRECTION_DISAGREEMENT:'+sid)
        plan.update(type=typ,source_id=IDS['source'+copied],target_id=IDS['target'],baseline_threshold=baseline,copied_threshold=copied,candidate_threshold=candidate,reopened_threshold=reopen,initial_target_type='liquid',initial_target_type_provenance='本次合成fixture固定初态，不宣称历史现场type',save_count=1,recovery_policy='不重试save；失败退出丢草稿，重开fixture.last_saved；已确认保存后保留已保存状态')
        plan['actions']=[{'operation':'select','id':IDS['target']},{'operation':'expand_diagnostic_summary'}, {'operation':'configure_type_and_axes','type':typ,'axes':clone(axes)},{'operation':'update_baseline','threshold':baseline},{'operation':'select_copy','id':plan['source_id'],'threshold':copied},{'operation':'select_paste_confirm','id':IDS['target']},{'operation':'copy_target_as_source'},{'operation':'save_once'},{'operation':'leave_reopen_saved'},{'operation':'read_diagnostic_and_screenshot'}]
        for i,line in enumerate(lines,1):
            if any(t in line for t in ['assertTree(r.baseline','assertTree(r.sourceBeforeCopy','const candidateResponse','const reopenedQuery','const ids','const axisConfiguration']):plan['source_proofs'].append({'line':i,'quote':line})
        req={'id':IDS['target'],'tableId':IDS['dataset'],'type':typ,'customFilter':clone(TREE[candidate])}
        for axis in axes['axes']:req[axis['axis']]=clone(axis['fields'])
        for axis in axes['clear_optional_axes']:req[axis]=[]
        exported=descriptor(TREE[copied]);exported={k:exported[k] for k in ['tree','ownKeys','undefinedPaths']}
        plan['expected']={'baseline_threshold':baseline,'copied_threshold':copied,'candidate_threshold':candidate,'reopened_threshold':reopen,'request':req,'candidate_query_count':1,'save_count':1,'source_id':plan['source_id'],'target_id':IDS['target'],'source_export':exported,'reopened_clipboard':None,'reopened_pasteReason':'clipboard_empty','final_type':typ}
        direction_audit.append({'scenario_id':sid,'baseline':baseline,'copied':copied,'candidate':candidate,'reopened':reopen,'r001_expected':old['expected'],'r001_invalid':old['expected']['baseline_threshold']!=baseline,'proofs':plan['source_proofs']})
    else:
        plan['actions']=clone(old['operations']);plan['expected']=clone(old['expected']);plan.update(type='bubble-map',source_id=IDS['source500'],target_id=IDS['target'],baseline_threshold='200',copied_threshold='500',candidate_threshold='500',reopened_threshold='500',save_count=old['expected'].get('save_requests',0))
    plan['initial']={'source500':diag(TREE['500']),'source200':diag(TREE['200']),'target':diag(TREE[plan.get('baseline_threshold','200')]),'last_saved_threshold':plan.get('baseline_threshold','200'),'last_saved_type':plan.get('initial_target_type',plan['type']),'canvas_bytes_base64':base64.b64encode(b'S052-owned-canvas-before').decode()}
    plans.append(plan)
P={p['scenario_id']:p for p in plans}

# 逐家族具体差异；这些数值为Design oracle，不能由Builder或adapter填写pass。
for kind in ['gauge','liquid']:
    p=P['OBS-NUMERIC-'+kind.upper()];p.update(type=kind,save_count=1)
    p['initial']['last_saved_type']=kind
    p['expected'].update(baseline_value=6761,candidate_value=5093,reopened_value=5093,amount_dataeaseName='f_279128a5b9f8601b',series_type=kind,series_name='amount',series_data=[5093],baseline_threshold='200',candidate_threshold='500',reopened_threshold='500')
    p['numeric_source_refs']=numeric_refs;p['numeric_observations']=numeric[kind];p['numeric_oracle_policy']='保留实际wire的6761/5093及series值；适配fixture直接提供这些原响应数据。旧脚本未断言可配置range min/max，不捏造范围边界。'
p=P['OBS-MAP-REGION-PROBE'];p.update(type='map',save_count=0,copied_threshold=None,candidate_threshold=None,reopened_threshold=None)
p['actions']=['select target200、正常summary展开读诊断','清原轴→切map→地区province/指标amount','点击.area-tree-select input，采selectorHtml/dropdowns/treeLabels','正常关闭区域dropdown；取消未提交dialog；退出丢草稿→重开last_saved bubble-map200；关闭本次自建资源（borrowed page不关）']
p['expected']={'exit':0,'classification':'probe_complete','terminal_reason':'REGION_PROBE_ONLY_NO_SAVE','candidate_query_count':0,'save_count':0,'selectorHtml':'<input readonly value="中国"><span>区域</span>','dropdowns':['中国\n广东省\n浙江省'],'treeLabels':['中国','广东省','浙江省'],'restored_type':'bubble-map','restored_threshold':'200','restored_clipboard':None,'dropdown_open_after_cleanup':False,'copy_click_count':0,'paste_click_count':0}
p['probe_fixture']={'selectorHtml':p['expected']['selectorHtml'],'dropdowns':p['expected']['dropdowns'],'treeLabels':p['expected']['treeLabels'],'last_saved_type':'bubble-map','last_saved_tree':clone(TREE['200'])};p['source_proofs']=[{'line':i,'quote':line} for i,line in enumerate((ROOT/p['source_ref']['path']).read_text().splitlines(),1) if i in [233,234,307,310,313,315,316,320,323,325]]
p=P['OBS-FIELD-COMPATIBILITY'];specs=[('loading','fields_unavailable'),('network_abort','fields_unavailable'),('missing_reference','field_incompatible'),('same_name_different_id','field_incompatible'),('different_type','field_incompatible'),('duplicate_reference','field_incompatible'),('malformed_arrays','fields_unavailable'),('valid_empty','field_incompatible'),('unreferenced_removed',None)]
p['metadata_cases']=[]
base_meta={'dimensionList':[clone(CATALOG['shop'])],'quotaList':[clone(CATALOG['amount']),clone(CATALOG['target'])]}
for name,reason in specs:
    payload=clone(base_meta);transport='HTTP200/code0';during=None
    if name=='loading':during={'fieldsReady':False,'pasteReason':'fields_unavailable','pasteDisabled':True}
    elif name=='network_abort':transport='route.abort(failed)';payload=None
    elif name=='missing_reference':payload['quotaList']=[f for f in payload['quotaList'] if f['id']!='1793083721146']
    elif name=='same_name_different_id':payload['quotaList'][0]['id']='1793083721999'
    elif name=='different_type':payload['quotaList'][0]['deType']=0
    elif name=='duplicate_reference':payload['quotaList'].append(clone(payload['quotaList'][0]))
    elif name=='malformed_arrays':payload['quotaList']={'invalid':True}
    elif name=='valid_empty':payload={'dimensionList':[],'quotaList':[]}
    elif name=='unreferenced_removed':payload['quotaList']=[f for f in payload['quotaList'] if f['id']!='1793083721162']
    p['metadata_cases'].append({'name':name,'metadata':payload,'transport':transport,'during':during,'after':{'pasteReason':None if name=='loading' else reason,'pasteDisabled':False if name in ['loading','unreferenced_removed'] else True,'clipboard':descriptor(TREE['500']),'candidate_query_count':1 if name=='unreferenced_removed' else 0,'save_count':0}})
p['expected']={'metadata_cases':[{k:v for k,v in x.items() if k in ['name','during','after']} for x in p['metadata_cases']],'restore_threshold':'200','restore_clipboard':None,'save_count':0};p['initial_metadata']=base_meta
p=P['OBS-STOCK-LINE-MISSING-COLUMNS'];order=[f['id'] for a in p['axes']['axes'] if a['axis']=='yAxis' for f in a['fields']]
p['stock_oracle']={'field_order_names':['open','close','low','high'],'field_order_ids':order,'max_drag_batches':2,'first_observed_order':[order[0],order[3],order[2],order[1]],'second_input_ids':[order[0],order[3],order[2],order[1]],'second_observed_order':order,'expected_attempts':2,'xAxis_date':{'id':'1793083721147','deType':1,'groupType':'d','dateStyle':'y_M_d','datePattern':'date_sub','sort':'desc'}}
p['expected']['stock']=clone(p['stock_oracle']);p['expected']['request']['xAxis'][0].update(p['stock_oracle']['xAxis_date'])
p=P['OBS-PASTE-HISTORY'];p['expected']={'threshold_sequence':['200','500','200','500'],'query_thresholds':['200','500','200','500'],'clipboard_tree':clone(TREE['500']),'save_count':0,'restored_threshold':'200','restored_clipboard':None,'undo_button':'.left-area .opt-area .toolbar-hover-icon:first','redo_button':'.opt-icon-redo'}
p=P['OBS-PICTURE-SAVE-WIRE'];p.update(target_id=IDS['picture'],type='table-info',save_count=1);p['expected']={'query_count':1,'candidate_threshold':'500','save_count':1,'save_http_status':200,'save_code':0,'images':[{'complete':True,'naturalWidth':120,'naturalHeight':80,'visible':True}],'reopened_threshold':'500','reopened_clipboard':None};p['initial']['target']=diag(TREE['200'])
p=P['OBS-STATIC-DATE-POSITIVE'];p.update(source_id=IDS['target'],target_id=IDS['source500'],type='symbolic-map',save_count=2)
p['expected']={'native_input':'2024-03-15','native_leaf':clone(tree_date()['items'][0]),'copied_tree':tree_date(),'candidate_tree':tree_date(),'candidate_id':IDS['source500'],'first_save_trees':{IDS['target']:tree_date(),IDS['source500']:tree_date()},'restore':{IDS['target']:{'type':'bubble-map','fieldId':'1793083721146','value':'200','term':'gt'},IDS['source500']:{'type':'symbolic-map','fieldId':'1793083721146','value':'500','term':'gt'}},'save_count':2,'reopened_clipboard':None,'final_permissions':{r:'unknown' for r in roles},'restoration_comparison':'只比较上列语义字段，不要求own-key/timeType归一化前字节相等'}
p=P['OBS-S2-CANONICAL-PAGINATION'];p.update(type='table-info',baseline_threshold='500',copied_threshold='200',candidate_threshold='200',reopened_threshold='200',source_id=IDS['source200'])
p['expected']={'style':{'tablePageMode':'page','tablePageStyle':'simple','tablePageSize':10},'paste_tree':clone(TREE['200']),'candidate_query_count':1,'page2_request':{'id':IDS['target'],'type':'table-info','chartExtRequest':{'goPage':2},'customFilter':clone(TREE['200'])},'canonical_edit_request':{'id':IDS['target'],'customFilter':clone(TREE['300'])},'frame_sample_count':2,'frame_spacing_ms':300,'save_count':0,'restored_type':'bubble-map','restored_threshold':'200','restored_clipboard':None};p['initial']['target']=diag(TREE['500']);p['initial']['last_saved_threshold']='200';p['initial']['last_saved_type']='bubble-map'
for sid in ['OBS-ROLE-PERMISSION-CONTROLS','OBS-ROLE-INFLIGHT-PERMISSION']:
 p=P[sid];p['role_cases']=[]
 if sid=='OBS-ROLE-INFLIGHT-PERMISSION':p['type']='area';p['initial']['last_saved_type']='area'
 for role in roles:
  for state in ['deny','unknown']:
   perms={r:'allow' for r in roles};perms[role]=state
   p['role_cases'].append({'role':role,'state':state,'permissions':perms,'copyReason':'permission_denied' if state=='deny' else 'permission_unknown','pasteReason':'permission_denied' if state=='deny' else 'permission_unknown','copyDisabled':True,'pasteDisabled':True,'query_count':0 if sid.endswith('CONTROLS') else 1,'target_tree':clone(TREE['200']),'clipboard_tree':clone(TREE['500']),'session':{'identityEpoch':1,'editSessionId':1}})
 p['expected']={'role_cases':clone(p['role_cases']),'save_count':0,'final_permissions':{r:'unknown' for r in roles}}
 if sid.endswith('CONTROLS'):p['expected'].update(initial_permissions={r:'unknown' for r in roles},mixed_permissions={'read-source':'unknown','read-dataset':'allow','edit-target':'deny'},mixed_reason='permission_denied',all_allow_copyReason=None,total_query_count=0)
 else:p['expected'].update(total_held_queries=6,old_canvas_bytes_base64=p['initial']['canvas_bytes_base64'],restored_threshold='200',restored_clipboard=None)
p=P['OBS-T-HEATMAP-MISSING-COLUMNS'];p['surface_fault']={'wait_selector':'canvas:visible:first','timeout_ms':20000,'surface_nodes':[{'tag':'SVG','display':'block','visibility':'visible','rect':{'width':120,'height':80}}],'root_screenshot_bytes_base64':base64.b64encode(b'S052-t-heatmap-surface-failure-image').decode(),'primary_error':'CANVAS_VISIBLE_TIMEOUT','classification':'execution_error','exit':2,'surface_failure_screenshot_required':True,'recovery_saved_threshold':'500','save_count':0}
p=P['OBS-SAVE-FAILURE'];p['expected']={'abort_path':'/api/dataVisualization/updateCanvas','abort_count':1,'http_save_success_count':0,'observed_success_toast_in_800ms':False,'save_loading':False,'edited_tree':clone(TREE['500']),'saved_before_tree':clone(TREE['200']),'saved_after_tree':clone(TREE['200']),'restored_type':'bubble-map','restored_clipboard':None,'retry_save_count':0}
p=P['OBS-REPEATED-PASTE'];p['expected']={'operation_ids':[1,2],'candidate_queries_per_attempt':[1,1],'outcomes':['success','success'],'clipboard_tree':clone(TREE['500']),'save_count':0,'restored_threshold':'200','restored_clipboard':None}
p=P['OBS-INFLIGHT-TARGET-SWITCH'];p['type']='area';p['initial']['last_saved_type']='area';p['expected']={'held_target_id':IDS['target'],'new_selected_id':IDS['source200'],'wire_status':200,'wire_code':0,'old_target_tree':clone(TREE['200']),'clipboard_tree':clone(TREE['500']),'session':{'identityEpoch':1,'editSessionId':1},'canvas_bytes_base64':p['initial']['canvas_bytes_base64'],'save_count':0}
p=P['OBS-SYMBOLIC-PANEL-REOPEN'];p.update(type='symbolic-map',target_id=IDS['source500']);p['initial']['target']=diag(TREE['500']);p['initial']['last_saved_type']='symbolic-map';p['initial']['last_saved_threshold']='500';p['expected']={'reopened_tree':clone(TREE['500']),'reopened_clipboard':None,'find_http':200,'find_code':0,'getData_http':200,'getData_code':0,'owned_context_closed':True,'owned_page_closed':True,'borrowed_browser_closed':False,'upstream_identity':'Unknown unless explicit fixture observation provides source'}
p=P['OBS-EMPTY-TARGET-NETWORK'];p['initial']['target']=diag({'logic':'and','items':[]},descriptor(TREE['500']));p['expected']={'before_copyReason':'empty_source','before_pasteReason':None,'candidate_queries':1,'save_count':0,'after_tree':clone(TREE['500']),'clipboard_tree':clone(TREE['500']),'query_outcome':'success','mutation_observer_disconnected':True,'restored_threshold':'200','restored_clipboard':None}

for p in plans:
 p['initial']['views']={IDS['source500']:{'type':'symbolic-map','tree':clone(TREE['500'])},IDS['source200']:{'type':'rich-text','tree':clone(TREE['200'])},IDS['target']:{'type':p['initial']['last_saved_type'],'tree':clone(TREE[p['initial']['last_saved_threshold']])},IDS['picture']:{'type':'table-info','tree':clone(TREE['200'])}}
 # 来源只是provenance；运行物化fixture不读取MVP或原Dashboard。
 p['source_ref']['runtime_dependency']=False
dump(OUT/'scenario-fixtures-r002.json',{'schema_version':'s052_scenario_fixtures_v2','tree_source_ref':ref(area_evidence),'numeric_source_refs':numeric_refs,'plans':plans,'fixture_layers':'原字段/方向/UI语义；Page返回受控数据。任何历史现场事实不由synthetic值证明','provenance_refs_are_runtime_dependencies':False})
dump(OUT/'direction-audit-r002.json',{'schema_version':'s052_direction_audit_v2','count':41,'corrected_count':sum(x['r001_invalid'] for x in direction_audit),'rows':direction_audit,'region_reachability':P['OBS-MAP-REGION-PROBE']['source_proofs']})

FIXTURES=[];NEW=[];DELTA=[]
def make_fixture(cid,files=None,absent=None,settings=None):
 slot=hashlib.sha256(cid.encode()).hexdigest()[:20]
 f={'case_id':cid,'slot':slot,'files':files or {},'absent_paths':absent or []}
 if settings is not None:f['files']['settings.json']=text(settings)
 FIXTURES.append(f);return {'slot':slot,'settings':'settings.json' if settings is not None else None,'files':list(f['files']),'absent_paths':f['absent_paths']}
def result(exit=0,classification='pass',fingerprint=None,execution_ok=True,**observed):
 return {'exit':exit,'classification':classification,'execution_ok':execution_ok,'failure_fingerprint':fingerprint,'observed':observed,'primary_error':None,'cleanup_errors':[]}
def newcase(cid,cr,input,expected,kind='boundary'):
 c={'case_id':cid,'cr_ids':cr,'qac_ids':['QAC-09'],'scenario_id':cid.split('/')[0],'kind':kind,'input':input,'expected':expected,'failure_fingerprint':expected.get('failure_fingerprint'),'oracle':'逐值比对独立冻结expected与真实维护UUT结果/实际能力调用trace；constructor不执行UUT','evidence_layer':'受控fixture/维护UUT待执行','green_status':'not_run'};NEW.append(c);return c
def observer_events(plan):
 b=plan.get('baseline_threshold','200');c=plan.get('candidate_threshold') or b
 # 平台事件与结果oracle分离；仅固定操作触发值，不提供pass/expected给UUT。
 events={'fixture_id':plan['fixture_id'],'page_ownership':'borrowed','browser_ownership':'borrowed','initial':clone(plan['initial']),'selector_returns':{'details.open':False,'summary.visible':True,'diagnostic.pre_count_before_expand':0,'diagnostic.pre_count_after_expand':1},'action_effects':{'summary.click':{'details.open':True},'copy.click':{'clipboard':descriptor(TREE[plan.get('copied_threshold') or b])},'paste.confirm':{'target_tree':clone(TREE[c]),'operationId':1,'outcome':'success'}},'request_events':[{'request_ref':'q0','sequence':0,'path':'/api/chartData/getData','id':plan['target_id'],'type':plan['type'],'status':200,'body_code':0,'customFilter':clone(TREE[c])}],'cleanup_initial_resources':{'own_listeners':['request:h1','response:h2','pageerror:h3'],'own_routes':[],'own_timers':[],'borrowed_page_open':True},'scenario_data':{k:clone(v) for k,v in plan.items() if k in ['axes','metadata_cases','initial_metadata','role_cases','probe_fixture','numeric_observations']}}
 sid=plan['scenario_id']
 if 'request' in plan['expected']:events['request_events'][0].update(clone(plan['expected']['request']))
 if 'MISSING-COLUMNS' in sid:
  events['action_effects']['update_baseline.click']={'target_tree':clone(TREE[b])}
  events['action_effects']['save.click']={'status':200,'body':{'code':0},'saved_target_tree':clone(TREE[c]),'saved_target_type':plan['type']}
  events['action_effects']['reopen.goto']={'target_tree':clone(TREE[c]),'clipboard':None,'target_type':plan['type']}
 if sid=='OBS-STOCK-LINE-MISSING-COLUMNS':
  events['scenario_data']['stock_drag_observations']={'first_ids':clone(plan['stock_oracle']['first_observed_order']),'second_ids':clone(plan['stock_oracle']['second_observed_order']),'third_batch_requested':False}
 if sid=='OBS-PASTE-HISTORY':events['action_effects'].update({'undo.click':{'target_tree':clone(TREE['200'])},'redo.click':{'target_tree':clone(TREE['500'])},'reopen.goto':{'target_tree':clone(TREE['200']),'clipboard':None}})
 if sid=='OBS-REPEATED-PASTE':events['scenario_data']['paste_completions']=[{'operationId':1,'outcome':'success'},{'operationId':2,'outcome':'success'}]
 if sid=='OBS-PICTURE-SAVE-WIRE':events['scenario_data']['images']=clone(plan['expected']['images']);events['action_effects']['reopen.goto']={'target_tree':clone(TREE['500']),'clipboard':None,'images':clone(plan['expected']['images'])}
 if sid=='OBS-STATIC-DATE-POSITIVE':events['scenario_data']['native_date_leaf']=clone(plan['expected']['native_leaf']);events['scenario_data']['restored_views']=clone(plan['expected']['restore']);events['request_events'][0]['customFilter']=tree_date();events['action_effects']['paste.confirm']['target_tree']=tree_date()
 if sid=='OBS-S2-CANONICAL-PAGINATION':events['scenario_data']['page2_request']=clone(plan['expected']['page2_request']);events['scenario_data']['canonical_edit_request']=clone(plan['expected']['canonical_edit_request']);events['action_effects']['reopen.goto']={'target_type':'bubble-map','target_tree':clone(TREE['200']),'clipboard':None}
 if sid=='OBS-SAVE-FAILURE':events['scenario_data']['save_transport']={'route_abort':'failed','abort_count':1,'toast_samples_800ms':[],'save_loading_after_settle':False};events['action_effects']['reopen.goto']={'target_tree':clone(TREE['200']),'clipboard':None}
 if sid=='OBS-INFLIGHT-TARGET-SWITCH' or sid=='OBS-ROLE-INFLIGHT-PERMISSION':events['scenario_data']['after_late_response']={'target_tree':clone(TREE['200']),'clipboard':descriptor(TREE['500']),'session':{'identityEpoch':1,'editSessionId':1},'canvas_bytes_base64':plan['initial']['canvas_bytes_base64']}
 if sid=='OBS-SYMBOLIC-PANEL-REOPEN':events['page_ownership']='owned';events['context_ownership']='owned';events['action_effects']['reopen.goto']={'target_tree':clone(TREE['500']),'clipboard':None}
 if sid=='OBS-MAP-REGION-PROBE':events['request_events']=[];events['action_effects']={'summary.click':{'details.open':True},'region.input.click':clone(plan['probe_fixture']),'reopen.goto':{'target_tree':clone(TREE['200']),'target_type':'bubble-map','clipboard':None}}
 return events

# 8类资源故障分别冻结，不再共用一组可被pass满足的布尔值。
resources={
'response_body_reordered':({'requests':[{'ref':'A','sequence':0,'body':'{"code":0,"data":"A"}'},{'ref':'B','sequence':1,'body':'{"code":0,"data":"B"}'}],'completion_order':['B','A'],'body_delays_ms':{'A':20,'B':0}},result(wire=[{'request_ref':'A','sequence':0,'body':'{"code":0,"data":"A"}'},{'request_ref':'B','sequence':1,'body':'{"code":0,"data":"B"}'}])),
'body_rejection':({'failure_point':'response[A].text','throw':'BODY_READ_FAILED','request_refs':['A']},result(2,'execution_error','BODY_CAPTURE_FAILED',False,wire=[{'request_ref':'A','body':None,'capture_error':'BODY_READ_FAILED'}])),
'pageerror':({'failure_point':'after_paste_before_success','emit_event':'pageerror','message':'S052_INJECTED_PAGE_ERROR'},result(2,'execution_error','PAGE_ERROR_OBSERVED',False,page_errors=['S052_INJECTED_PAGE_ERROR'])),
'timeout':({'failure_point':'wait_new_operation','pending_operation':1,'no_terminal_event':True,'timeout_ms':50},result(2,'execution_error','OBSERVATION_TIMEOUT',False,timeout_ms=50)),
'primary_failure_and_first_cleanup_failure':({'failure_point':'assert_candidate_tree','candidate_value':'999','cleanup_failures':[{'resource':'route:owned1','error':'UNROUTE_FAILED'}],'cleanup_resource_order':['route:owned1','listener:h1','listener:h2','observer:o1','timer:t1','page:owned1']},result(2,'cleanup_error','PRIMARY_AND_CLEANUP_FAILURE',False,cleanup_attempt_order=['route:owned1','listener:h1','listener:h2','observer:o1','timer:t1','page:owned1'],failed_resources=['route:owned1'],remaining_resources=['route:owned1'])),
'repeat_same_borrowed_page':({'runs':2,'page_ref':'borrowed:P1','output_slots':['runA','runB'],'initial_foreign_listeners':['foreign:F1']},result(runs=2,borrowed_page_open=True,foreign_listeners=['foreign:F1'],own_listener_counts_after_each=[0,0],output_slots=['runA','runB'])),
'concurrent_owned_runs':({'start_barrier':'both_contexts_created','runs':[{'id':'A','context':'owned:CA','page':'owned:PA','output':'A'},{'id':'B','context':'owned:CB','page':'owned:PB','output':'B'}]},result(outputs=['A','B'],closed_contexts=['owned:CA','owned:CB'],closed_pages=['owned:PA','owned:PB'],cross_run_closes=[])),
'unknown_adapter_import':({'failure_point':'adapter_import','module':'s052-undeclared-platform-module','known_modules':['node:fs','node:path'],'expected_UI_mutation_count':0},result(2,'execution_error','UNKNOWN_ADAPTER_IMPORT',False,ui_mutation_count=0,allocated_resources=[])),
}
for name,(settings,expected) in resources.items():
 expected['observed'].setdefault('own_listeners_remaining',0);expected['observed'].setdefault('own_routes_remaining',1 if name=='primary_failure_and_first_cleanup_failure' else 0);expected['observed'].setdefault('borrowed_page_closed',False)
 if name in ['body_rejection','pageerror','timeout','unknown_adapter_import']:expected['primary_error']={'code':expected['failure_fingerprint'],'phase':settings['failure_point']}
 if name=='primary_failure_and_first_cleanup_failure':expected['primary_error']={'code':'CANDIDATE_TREE_MISMATCH','phase':'candidate'};expected['cleanup_errors']=[{'resource':'route:owned1','code':'UNROUTE_FAILED'}]

# PNG纯编码fixture：2x3多色，RGB/RGBA，所有filter独立编码。不是decoder/UUT。
PIXELS=[[(11,20,31,255),(40,55,61,255)],[(70,81,92,255),(100,119,121,255)],[(130,141,152,255),(160,171,182,255)]]
def chunk(t,b):return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b)&0xffffffff)
def png(ch=3,filter=0,pixels=None,meta=None,mutation=None):
 pixels=clone(pixels or PIXELS);h=len(pixels);w=len(pixels[0]);prev=[0]*(w*ch);raw=b''
 for row in pixels:
  values=[v for pixel in row for v in pixel[:ch]];encoded=[]
  for i,v in enumerate(values):
   a=values[i-ch] if i>=ch else 0;b=prev[i];c=prev[i-ch] if i>=ch else 0;q=a+b-c;dist=[abs(q-a),abs(q-b),abs(q-c)];paeth=[a,b,c][dist.index(min(dist))]
   pred=[0,a,b,(a+b)//2,paeth][filter if filter<=4 else 0];encoded.append((v-pred)&255)
  raw+=bytes([filter])+bytes(encoded);prev=values
 if mutation=='short_scanline':raw=raw[:-1]
 if mutation=='trailing_scanline_bytes':raw+=b'X'
 ihdr=chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,16 if mutation=='depth16' else 8,3 if mutation=='unsupported_palette' else 2 if ch==3 else 6,0,0,1 if mutation=='interlaced' else 0))
 idat=chunk(b'IDAT',b'not-zlib' if mutation=='invalid_zlib' else zlib.compress(raw));iend=chunk(b'IEND',b'')
 payload=(b'' if mutation=='missing_IHDR' else ihdr)+(ihdr if mutation=='duplicate_IHDR' else b'')+(b'' if mutation=='missing_IDAT' else idat)+(b'' if mutation=='missing_IEND' else iend)
 data=b'\x89PNG\r\n\x1a\n'+payload
 if mutation=='bad_signature':data=b'BAD!'+data[4:]
 if mutation=='bad_CRC':data=data[:29]+bytes([data[29]^1])+data[30:]
 if mutation=='truncated_chunk':data=data[:-7]
 return data

# 新checker有效正例：HTTP/code/resource/save-load身份完整；constructor无checker判定逻辑。
CSV='id,amount,shop,longitude,latitude,end_longitude,end_latitude\n1,600,果元店,1,2,3,4\n2,700,南都店,1,2,3,4\n3,300,果元店,5,6,7,8\n4,900,别店,9,10,11,12\n'
E_FIELDS=[{'originName':k,'dataeaseName':'f_'+k} for k in ['id','amount','shop','longitude','latitude','end_longitude','end_latitude']]
def checker_bundle(mode,variant='valid'):
 threshold='10000' if variant=='legitimate_zero_query_rows' else '500';tree=clone(TREE['500']);tree['items'][0]['value']=threshold
 groups=[] if threshold=='10000' else [{'longitude':'1','latitude':'2','end_longitude':'3','end_latitude':'4','amount':'1300','representative_id':'1','representative_shop':'果元店'}]
 row={'f_longitude':1,'f_latitude':2,'f_end_longitude':3,'f_end_latitude':4,'f_amount':1300,'details':[{'f_id':'1','f_shop':'果元店','f_longitude':1,'f_latitude':2,'f_amount':1300}]}
 canvas={cid:{'id':cid,'type':'symbolic-map' if cid==IDS['source500'] else 'flow-map','customFilter':clone(tree)} for cid in [IDS['source500'],IDS['target']]}
 wire=[];marks=[];required=[('hard_reopened500','symbolic-map')] if mode=='symbolic-csv' else [('heat_stable_reopened','heat-map'),('flow_stable_reopened','flow-map'),('flow_corrected_stable_reopen','flow-map')]
 for n,(name,typ) in enumerate(required):
  req={'id':IDS['source500'] if mode=='symbolic-csv' else IDS['target'],'resourceId':IDS['resource'],'tableId':IDS['dataset'],'type':typ,'customFilter':clone(tree)}
  wire.append({'request_id':'query'+str(n),'url':'/api/chartData/getData','upstream':'/chartData/getData','status':200,'request':json.dumps(req),'body':json.dumps({'code':0,'data':{'id':req['id'],'type':typ,'data':{'sourceFields':clone(E_FIELDS),'detailFields':[],'fields':[],'tableRow':[] if not groups else [clone(row)]}}})})
  marks.append({'name':name,'resource_id':IDS['resource'],'wireEnd':len(wire),'diagnostic':{'source':{'tree':clone(tree)},'clipboard':None}})
 save_index=len(wire)
 wire.extend([{'request_id':'save1','url':'/api/dataVisualization/updateCanvas','upstream':'/dataVisualization/updateCanvas','status':200,'request':json.dumps({'id':IDS['resource'],'canvasViewInfo':canvas}),'body':'{"code":0}'},{'request_id':'load1','url':'/api/dataVisualization/findById','upstream':'/dataVisualization/findById','status':200,'request':json.dumps({'id':IDS['resource']}),'body':json.dumps({'code':0,'data':{'id':IDS['resource'],'canvasViewInfo':canvas}})}])
 if mode=='map-stable':marks.append({'name':'symbolic_restored_hard_reopen','resource_id':IDS['resource'],'wireEnd':len(wire),'diagnostic':{'clipboard':None}})
 events={'schema_version':'s052_wire_fixture_v2','resource_id':IDS['resource'],'wire':wire,'marks':marks,'pageErrors':[],'errors':[],'save_load_pairs':[{'save_request_id':'save1','load_request_id':'load1','resource_id':IDS['resource']}],'runtime_identity':None,'visual_observation':None}
 fixture={'schema_version':'s052_evidence_fixture_v2','fixture_id':'S052-'+mode,'resource_id':IDS['resource'],'dataset_id':IDS['dataset'],'component_ids':[IDS['source500'],IDS['target']],'allowed_shops':['果元店','南都店','香橙店','乐园店','红叶店','水围店'],'required_marks':[x[0] for x in required]+(['symbolic_restored_hard_reopen'] if mode=='map-stable' else []),'pairing':events['save_load_pairs'],'threshold':threshold,'evidence_layer':'synthetic','expected_runtime_identity':'Unknown','expected_visual_observation':'Unknown'}
 oracle={'matching_query_count':len(required),'save_load_pair_count':1,'groups':groups,'total_amount':'0' if not groups else '1300','persisted_trees':{cid:clone(tree) for cid in canvas},'hard_reload_clipboard':None,'runtime_identity':'Unknown','visual_observation':'Unknown'}
 def change_body(index,fn):v=json.loads(wire[index]['body']);fn(v);wire[index]['body']=json.dumps(v)
 def change_req(index,fn):v=json.loads(wire[index]['request']);fn(v);wire[index]['request']=json.dumps(v)
 if variant=='missing_field':change_body(0,lambda v:v['data']['data']['sourceFields'].pop(1))
 elif variant=='http_failure':wire[0]['status']=503
 elif variant=='business_failure':change_body(0,lambda v:v.update(code=7))
 elif variant=='wrong_amount':change_body(0,lambda v:v['data']['data']['tableRow'][0].update(f_amount=1299))
 elif variant=='wrong_representative':change_body(0,lambda v:v['data']['data']['tableRow'][0]['details'][0].update(f_id='3'))
 elif variant=='wrong_filter_tree':marks[0]['diagnostic'].setdefault('source',{})['tree']=clone(TREE['999'])
 elif variant=='wrong_saved_tree':change_body(save_index+1,lambda v:v['data']['canvasViewInfo'][IDS['target']].update(customFilter=clone(TREE['999'])))
 elif variant=='missing_save_load_pair':events['save_load_pairs']=[]
 elif variant=='missing_hard_reload':events['marks']=[x for x in marks if 'hard_reopen' not in x['name']]
 elif variant=='empty_observation':events['wire']=[];events['marks']=[];events['save_load_pairs']=[]
 elif variant=='unmatched_mark':events['marks'][0]['name']='wrong_mark'
 elif variant=='duplicate_query_key':change_body(0,lambda v:v['data']['data']['tableRow'].append(clone(row)))
 elif variant=='duplicate_save_pair':events['save_load_pairs'].append(clone(events['save_load_pairs'][0]))
 elif variant=='wrong_resource':change_req(save_index+1,lambda v:v.update(id='other-resource'))
 elif variant=='invalid_wireEnd':events['marks'][0]['wireEnd']=len(wire)+1
 elif variant=='schema_insufficient':events.pop('wire')
 return events,fixture,oracle

for old in oldcases['cases']:
 c=clone(old);cid=c['case_id'];expected=None;setting={};files={};absent=[]
 if cid.startswith('OBS-'):
  plan=P[c['scenario_id']];setting=observer_events(plan);expected=result(**clone(plan['expected']))
  if cid.endswith('/counterexample'):
   if c['scenario_id']=='OBS-MAP-REGION-PROBE':setting['scenario_data']['probe_fixture']['treeLabels']=[];finger='REGION_SAMPLE_EMPTY'
   elif c['scenario_id']=='OBS-FIELD-COMPATIBILITY':setting['scenario_data']['metadata_cases'][2]['metadata']['quotaList'].append(clone(CATALOG['amount']));finger='METADATA_REASON_MISMATCH'
   elif c['scenario_id']=='OBS-STOCK-LINE-MISSING-COLUMNS':setting['scenario_data']['stock_drag_observations']['second_ids']=list(reversed(plan['stock_oracle']['field_order_ids']));finger='STOCK_AXIS_ORDER_CALIBRATION_FAILED'
   elif c['scenario_id'].startswith('OBS-NUMERIC-'):setting['scenario_data']['numeric_observations'][1]['tableRow'][0]['f_279128a5b9f8601b']=5092;finger='NUMERIC_VALUE_MISMATCH'
   elif c['scenario_id']=='OBS-PASTE-HISTORY':setting['action_effects']['undo.click']['target_tree']=clone(TREE['500']);finger='HISTORY_UNDO_TREE_MISMATCH'
   elif c['scenario_id']=='OBS-PICTURE-SAVE-WIRE':setting['scenario_data']['images'][0]['naturalWidth']=0;finger='IMAGE_NOT_READY'
   elif c['scenario_id']=='OBS-REPEATED-PASTE':setting['scenario_data']['paste_completions'][1]['operationId']=1;finger='REPEATED_OPERATION_ID'
   elif c['scenario_id']=='OBS-ROLE-PERMISSION-CONTROLS':setting['scenario_data']['role_cases'][0]['permissions']['read-dataset']='deny';finger='CROSS_ROLE_OVERWRITE'
   elif c['scenario_id'] in ['OBS-INFLIGHT-TARGET-SWITCH','OBS-ROLE-INFLIGHT-PERMISSION']:setting['scenario_data']['after_late_response']['target_tree']=clone(TREE['500']);finger='OLD_TARGET_CHANGED'
   elif c['scenario_id']=='OBS-S2-CANONICAL-PAGINATION':setting['scenario_data']['page2_request']['chartExtRequest']['goPage']=1;finger='S2_PAGE_REQUEST_MISMATCH'
   elif c['scenario_id']=='OBS-SAVE-FAILURE':setting['scenario_data']['save_transport']['toast_samples_800ms']=['保存成功'];finger='FALSE_SAVE_SUCCESS'
   elif c['scenario_id']=='OBS-STATIC-DATE-POSITIVE':setting['scenario_data']['restored_views'][IDS['target']]['fieldId']='1793083721147';finger='SEMANTIC_RESTORE_FAILED'
   elif c['scenario_id']=='OBS-SYMBOLIC-PANEL-REOPEN':setting['action_effects']['reopen.goto']['clipboard']=descriptor(TREE['500']);finger='REOPEN_CLIPBOARD_NOT_EMPTY'
   else:setting['request_events'][0]['customFilter']['items'][0]['value']='999';finger='CANDIDATE_TREE_MISMATCH'
   expected=result(1,'assertion_failure',finger,True,ui_mutation_observed=True,save_count=0)
   if c['scenario_id']=='OBS-STATIC-DATE-POSITIVE':expected['observed']['save_count']=2
   if c['scenario_id']=='OBS-SAVE-FAILURE':expected['observed'].pop('save_count');expected['observed'].update(aborted_save_attempt_count=1,successful_save_count=0)
 elif cid.startswith('S052-OBS-RESOURCES/'):
  name=cid.rsplit('/',1)[1];setting,expected=clone(resources[name])
 elif cid.startswith('S052-OBS-INPUT/'):
  name=cid.rsplit('/',1)[1];setting=observer_events(P['OBS-AREA-MISSING-COLUMNS']);setting['input_fault']={'name':name,'missing_target':None,'bad_digest':'0'*64,'unknown_scenario':'OBS-UNKNOWN','occupied_file':'result.json','escaped_output':'../outside/result.json','origin':'http://invalid.local','missing_capability':'page.getByTestId'}
  expected=result(2,'input_error',name.upper(),False,ui_mutation_count=0,allocated_resources=[])
  if name=='occupied_output':files['result.json']=text('existing-output\n')
 elif cid.startswith('S052-WATCH'):
  mode=cid.rsplit('/',1)[1];setting={'mode':mode,'lease_seconds':0.3,'term_grace_seconds':0.15,'kill_grace_seconds':0.5,'bounded_child_seconds':4,'private_root_mode':'0700','config_mode':'0600','slot_files':['process-identity.json','process-result.json','stop'],'factory_kind':'owned-Python-only-test-seam','production_argv_unchanged':True,'manager_initial_umask':'0022','manager_initial_signal_handlers':{'SIGTERM':'custom_TERM','SIGINT':'custom_INT'},'sentinel':{'new_session':True,'sleep_seconds':4}}
  expected=clone(c['expected']);raw_rc={'natural_zero':0,'natural_seven':7,'natural_signal':-15}.get(mode,-15)
  expected.update(leader_reaped=mode not in ['spawn_failure'],raw_returncode=None if mode=='spawn_failure' else -9 if mode=='TERM_ignored_KILL' else raw_rc,group_empty=True if mode!='cleanup_error' else None,group_observation='empty' if mode!='cleanup_error' else 'unknown',cleanup_classification='cleanup_error' if mode=='cleanup_error' else 'complete',sentinel_alive=True,restored_umask='0022',restored_handlers={'SIGTERM':'custom_TERM','SIGINT':'custom_INT'})
  if cid.startswith('S052-WATCH-INPUT/'):
   expected=result(2,'input_error','WATCH_INPUT_REFUSED',False,child_spawn_count=0,sentinel_alive=True);setting['fault']=mode
  setting['child_python']={'natural_zero':'raise SystemExit(0)','natural_seven':'raise SystemExit(7)','natural_signal':'import os,signal;os.kill(os.getpid(),signal.SIGTERM)','TERM_ignored_KILL':'import signal,time;signal.signal(signal.SIGTERM,signal.SIG_IGN);time.sleep(4)'}.get(mode,'import time;time.sleep(4)')
  setting['trigger']={'explicit_stop':{'at_ms':100,'action':'create owned stop file'},'parent_TERM_declared':{'at_ms':100,'action':'send SIGTERM to current manager PID','expected_stop':['parent_signal']},'parent_TERM_undeclared':{'at_ms':100,'action':'send SIGTERM to current manager PID','expected_stop':[]},'lease_declared':{'at_ms':300,'action':'lease deadline','expected_stop':['lease_expired']},'lease_undeclared':{'at_ms':300,'action':'lease deadline','expected_stop':[]},'manager_error':{'at':'after_spawn_before_loop','throw_type':'RuntimeError','message':'SIMULATED_PARENT_ERROR'},'cleanup_error':{'at':'group_probe_after_TERM','throw_type':'PermissionError','errno':'EPERM'},'spawn_failure':{'at':'Popen_factory','throw_type':'FileNotFoundError','errno':'ENOENT'},'TERM_ignored_KILL':{'at_ms':100,'action':'create owned stop file','expected_stop':['explicit_stop']}}.get(mode,{'action':'natural child outcome'})
  if not cid.startswith('S052-WATCH-INPUT/'):
   expected['classification']='pass' if mode=='natural_zero' else 'cleanup_error' if mode=='cleanup_error' else 'execution_error' if mode in ['manager_error','spawn_failure'] else 'expected_stop' if mode in ['explicit_stop','parent_TERM_declared','lease_declared','TERM_ignored_KILL'] else 'application_failure'
   expected['execution_ok']=mode not in ['manager_error','cleanup_error','spawn_failure'];expected['primary_error']={'code':'SIMULATED_PARENT_ERROR','phase':'after_spawn_before_loop'} if mode=='manager_error' else {'code':'SPAWN_FAILED','phase':'Popen_factory'} if mode=='spawn_failure' else None;expected['cleanup_errors']=[{'code':'OWN_GROUP_UNOBSERVABLE','phase':'group_probe_after_TERM'}] if mode=='cleanup_error' else []
 elif cid.startswith('S052-PNG'):
  variant=cid.split('/')[1];ch=4 if variant.startswith('RGBA-') else 3;filter=int(variant[-1]) if '-filter' in variant else 0
  before=png(ch,filter);after=before
  if variant=='different_pixel':pixels=clone(PIXELS);pixels[0][0]=(11,20,32,255);after=png(3,0,pixels)
  elif variant=='different_dimensions':after=png(3,0,[row+[(1,2,3,255)] for row in PIXELS])
  elif variant=='RGB_vs_RGBA':after=png(4,4)
  elif variant in ['RGB-filter0','RGB-filter1','RGB-filter2','RGB-filter3','RGB-filter4','RGBA-filter0','RGBA-filter1','RGBA-filter2','RGBA-filter3','RGBA-filter4']:after=png(ch,(filter+1)%5)
  elif variant!='missing_file':after=png(3,5 if variant=='filter5' else 0,mutation=variant)
  files={'before.png':binary(before)}
  if variant=='missing_file':absent=['after.png']
  else:files['after.png']=binary(after)
  setting={'before':'before.png','after':'after.png','python_optimized':cid.endswith('/O'),'python_modes':['normal','O'] if not cid.startswith('S052-PNG-ERROR/') else ['O'] if cid.endswith('/O') else ['normal'],'commands':['compare','equality-gate'],'pixels_rgba':PIXELS};expected=clone(c['expected'])
  if cid.startswith('S052-PNG-ERROR/'):
   expected.update(execution_ok=False,primary_error={'code':'PNG_INPUT_REFUSED','phase':'decode'},cleanup_errors=[])
  else:
   expected['command_results']={'compare':{'exit':expected['compare_exit'],'classification':'pass','execution_ok':True},'equality-gate':{'exit':expected['gate_exit'],'classification':'pass' if expected['gate_exit']==0 else 'assertion_failure','execution_ok':True}};expected['applies_to_python_modes']=['normal','O']
 elif cid.startswith('S052-EVIDENCE/'):
  _,mode,variant,opt=cid.split('/');events,fixture,oracle=checker_bundle(mode,variant);setting={'mode':mode,'events':'events.json','csv':'fixture.csv','fixture':'fixture.json','output':'result.json','python_optimized':opt=='O'}
  files={'fixture.csv':text(CSV),'fixture.json':text(fixture)}
  if variant=='missing_file':absent=['events.json'];expected=result(2,'input_error','INPUT_FILE_MISSING',False,success_output=False)
  else:
   files['events.json']=text(events);valid=variant in ['valid','legitimate_zero_query_rows'];expected=result(0 if valid else 1,'pass' if valid else 'evidence_rejected',None if valid else 'EVIDENCE_'+variant.upper(),True,**oracle) if valid else result(1,'evidence_rejected','EVIDENCE_'+variant.upper(),True,success_output=False)
 elif cid.startswith('S052-DELIVERY/'):
  mode=cid.split('/')[1];setting={'fault':mode,'selected_inventory':'s052-v1','old_version':'s051-v1','old_count':58,'new_count':59,'old_argv_order':'frozen current inventory-r001.json s051-v1','child_stub_exit':7 if mode=='child_exit_nonzero' else 0,'mutation':{'inventory_omission':'remove s052-observation-tools','inventory_reorder':'swap final two entries','replay_missing_fixture':'delete fixture.csv','replay_sha_mismatch':'replace fixture.csv first byte','replay_reads_original_tree':'open original Dashboard after source tree detached','missing_dependency':'node executable deliberately missing from child env','output_collision':'precreate result.json'}.get(mode,mode)};expected=result(2,'execution_error','S052_DELIVERY_REJECTED',False,no_false_pass=True)
 else:raise RuntimeError('UNHANDLED_CASE:'+cid)
 f=make_fixture(cid,files,absent,setting);c['input']={'fixture_slot':f['slot'],'settings_file':'settings.json','materializer':'construct_fixtures.py','files':f['files'],'absent_paths':absent};c['expected']=expected;c['failure_fingerprint']=expected.get('failure_fingerprint') if isinstance(expected,dict) else None;c['green_status']='not_run';c['oracle']='逐字段实际UUT结果与本条冻结expected比较；读取能力实际调用trace；constructor只提供输入，不实现判定/维护UUT'
 if expected!=old['expected']:DELTA.append({'case_id':cid,'old_expected':old['expected'],'new_expected':expected,'reason':'B01/B02/B03/B04/B05预审未通过的Design oracle更正；旧工件保留，不作为已验合同'})
 NEW.append(c)

# 已明示不变量新增具体子案，不替换原259身份。
for variant in ['duplicate_IHDR','missing_IDAT']:
 for opt in ['normal','O']:
  cid=f'S052-PNG-ERROR/{variant}/{opt}';f=make_fixture(cid,{'before.png':binary(png()),'after.png':binary(png(mutation=variant))},settings={'commands':['compare','equality-gate'],'python_optimized':opt=='O','before':'before.png','after':'after.png'})
  newcase(cid,['CR-23'],f,result(2,'input_error','PNG_INPUT_REFUSED',False,equal=None,no_success_output=True),'negative')
for mode in ['symbolic-csv','map-stable']:
 for variant in ['bad_json','schema_insufficient','wrong_resource','invalid_wireEnd']:
  for opt in ['normal','O']:
   cid=f'S052-EVIDENCE/{mode}/{variant}/{opt}';events,fixture,oracle=checker_bundle(mode,variant);files={'fixture.csv':text(CSV),'fixture.json':text(fixture),'events.json':text('{"wire":[' if variant=='bad_json' else events)}
   f=make_fixture(cid,files,settings={'mode':mode,'events':'events.json','fixture':'fixture.json','csv':'fixture.csv','python_optimized':opt=='O','output':'result.json'})
   # schema不足是可解析但不满足输入schema，不是业务证据拒绝。
   inputerror=variant in ['bad_json','schema_insufficient'];newcase(cid,['CR-24'],f,result(2 if inputerror else 1,'input_error' if inputerror else 'evidence_rejected','JSON_PARSE_FAILED' if variant=='bad_json' else 'INPUT_SCHEMA_INVALID' if variant=='schema_insufficient' else 'EVIDENCE_'+variant.upper(),not inputerror,success_output=False),'negative')

# stock的每一个逐值保护和最多两次拖拽都给单变异反例。
stock=P['OBS-STOCK-LINE-MISSING-COLUMNS'];stock_mutations={
 'first_membership_duplicate':('/stock_oracle/first_observed_order',[order[0]]*4,'STOCK_FIRST_AXIS_MEMBERSHIP_MISMATCH'),
 'second_order_wrong':('/stock_oracle/second_observed_order',list(reversed(order)),'STOCK_AXIS_ORDER_CALIBRATION_FAILED'),
 'third_attempt_forbidden':('/stock_oracle/max_drag_batches',3,'STOCK_AXIS_ORDER_CALIBRATION_FAILED'),
 'date_deType':('/expected/request/xAxis/0/deType',0,'EXPECTED_DAY_DATE_CONFIGURATION'),
 'date_groupType':('/expected/request/xAxis/0/groupType','q','EXPECTED_DAY_DATE_CONFIGURATION'),
 'date_dateStyle':('/expected/request/xAxis/0/dateStyle','y_M','EXPECTED_DAY_DATE_CONFIGURATION'),
 'date_datePattern':('/expected/request/xAxis/0/datePattern','dynamic','EXPECTED_DAY_DATE_CONFIGURATION'),
 'date_sort':('/expected/request/xAxis/0/sort','asc','STOCK_REQUEST_SORT_NOT_DESC')}
def setpointer(obj,pointer,value):
 parts=pointer.strip('/').split('/');cur=obj
 for p in parts[:-1]:cur=cur[int(p)] if isinstance(cur,list) else cur[p]
 last=parts[-1]
 if isinstance(cur,list):cur[int(last)]=value
 else:cur[last]=value
for name,(pointer,value,finger) in stock_mutations.items():
 cid='S052-STOCK/'+name;data=observer_events(stock)
 if name=='first_membership_duplicate':data['scenario_data']['stock_drag_observations']['first_ids']=value
 elif name=='second_order_wrong':data['scenario_data']['stock_drag_observations']['second_ids']=value
 elif name=='third_attempt_forbidden':data['scenario_data']['stock_drag_observations'].update(second_ids=list(reversed(order)),third_batch_requested=True)
 else:
  key=pointer.rsplit('/',1)[1];data['request_events'][0]['xAxis'][0][key]=value
 f=make_fixture(cid,settings=data);newcase(cid,['CR-21'],f,result(1,'assertion_failure',finger,True,save_count=0,drag_batch_count_max=2),'negative')
for name,settings,expect in [
 ('region_sample_failure',{'throw_at':'selector.innerHTML','error':'SELECTOR_READ_FAILED'},result(2,'execution_error','REGION_SAMPLE_FAILED',False,save_count=0,candidate_query_count=0,restored_threshold='200')),
 ('region_restore_failure',{'throw_at':'reopen.findById','error':'FIND_FAILED'},result(2,'cleanup_error','REGION_RESTORE_FAILED',False,save_count=0,candidate_query_count=0,restored_threshold=None)),
 ('t_heatmap_surface_timeout',P['OBS-T-HEATMAP-MISSING-COLUMNS']['surface_fault'],result(2,'execution_error','CANVAS_VISIBLE_TIMEOUT',False,save_count=0,surface_failure_screenshot_required=True,recovered_threshold='500')),
 ('numeric_wrong_value',{'response_tableRow':[{'f_279128a5b9f8601b':5092}],'series_data':[5093]},result(1,'assertion_failure','NUMERIC_VALUE_MISMATCH',True,save_count=0)),
 ('picture_not_ready',{'images':[{'complete':True,'naturalWidth':0,'naturalHeight':0,'visible':True}]},result(1,'assertion_failure','IMAGE_NOT_READY',True,save_count=0)),
 ('date_restore_wrong_field',{'restored_target_leaf':{'fieldId':'1793083721147','value':'200','term':'gt'}},result(1,'assertion_failure','SEMANTIC_RESTORE_FAILED',True,save_count=2)),
 ('s2_wrong_page',{'request':{'chartExtRequest':{'goPage':1}}},result(1,'assertion_failure','S2_PAGE_REQUEST_MISMATCH',True,save_count=0)),
 ('history_undo_not_applied',{'afterUndo':{'source':{'tree':clone(TREE['500'])}}},result(1,'assertion_failure','HISTORY_UNDO_TREE_MISMATCH',True,save_count=0))]:
 cid='S052-UNIQUE/'+name;f=make_fixture(cid,settings=settings);newcase(cid,['CR-21'],f,expect,'negative')
 if name=='region_sample_failure':NEW[-1]['expected']['primary_error']={'code':'SELECTOR_READ_FAILED','phase':'region_sample'}
 if name=='region_restore_failure':NEW[-1]['expected']['cleanup_errors']=[{'code':'FIND_FAILED','phase':'restore_reopen'}]
 if name=='t_heatmap_surface_timeout':NEW[-1]['expected']['primary_error']={'code':'CANVAS_VISIBLE_TIMEOUT','phase':'baseline_screenshot'}

for mode,outer,groupstate in [('natural_leader_with_descendant',7,'empty'),('natural_zero_with_descendant',0,'empty'),('group_probe_permission_denied',2,'unknown'),('group_identity_drift',2,'identity_drift')]:
 cid='S052-WATCH-GROUP/'+mode;settings={'mode':mode,'leader_exit':0 if 'zero' in mode else 7,'descendant_sleep_seconds':4,'descendant_start_new_session':False,'sentinel_start_new_session':True,'term_grace_seconds':0.15,'kill_grace_seconds':0.5,'overall_timeout_seconds':5,'ownership_proof':['Popen start_new_session=True','parent-observed getpgid(child.pid)==child.pid','creation_nonce in owned inherited pipe/handshake','live group member holds inherited owner channel'],'leader_reap_is_not_group_empty':True,'fault':'EPERM' if 'permission' in mode else 'owner_nonce_mismatch' if 'drift' in mode else None}
 f=make_fixture(cid,settings=settings);newcase(cid,['CR-22'],f,{'exit':outer,'application_returncode':settings['leader_exit'],'leader_reaped':True,'group_state':groupstate,'cleanup_classification':'complete' if groupstate=='empty' else 'cleanup_error','unrelated_sentinel_alive':True,'handler_restored':True,'umask_restored':'0022','external_signal_count':0,'own_group_signal_allowed':groupstate=='empty','failure_fingerprint':None if groupstate=='empty' else 'OWN_GROUP_UNOBSERVABLE' if groupstate=='unknown' else 'OWN_GROUP_IDENTITY_DRIFT'})

# 每条case与fixture一一对齐，新增子案与原case分开统计。
ids=[x['case_id'] for x in NEW]
if len(set(ids))!=len(ids):raise RuntimeError('CASE_DUPLICATE')
if set(x['case_id'] for x in oldcases['cases'])-set(ids):raise RuntimeError('ORIGINAL_ID_REMOVED')
dump(OUT/'fixture-specs-r002.json',{'schema_version':'s052_fixture_specs_v2','fixtures':FIXTURES,'constructor_contract':'只构数据/能力事件，无维护UUT/pass；所有输出路径相对新owned根，内容字节固定','tree_source_ref':ref(area_evidence),'scenario_source_ref':ref(OUT/'scenario-fixtures-r002.json')})
cases={'schema_version':'de_quality_s052_frozen_cases_v2','session_id':'DE-EXEC-S052','frozen':True,'original_case_count':259,'original_case_ids':[x['case_id'] for x in oldcases['cases']],'new_subcase_count':len(NEW)-259,'cases':NEW,'fixture_spec_ref':ref(OUT/'fixture-specs-r002.json'),'constructor_ref':ref(OUT/'construct_fixtures.py'),'scenario_fixtures_ref':ref(OUT/'scenario-fixtures-r002.json'),'r001_not_accepted':'首轮设计冻结/实现入口均FAIL；本次显式更正oracle，不追认r001为已验合同','original_denominators':'24/11/7/DEV49及已有测试分母保持','red_policy':'valid_contract + execution_ok + target assertion fingerprint；input/import/setup/cleanup错误不作为业务RED；未来必须真实UUT，constructor/schema自检不是GREEN'}
dump(S052/'cases-r002.json',cases)
dump(OUT/'oracle-delta-r002.json',{'schema_version':'s052_oracle_delta_v2','old_cases_ref':ref(S052/'cases-r001.json'),'original_ids_preserved':True,'changed_oracles':DELTA,'direction_corrections':ref(OUT/'direction-audit-r002.json'),'new_subcase_ids':[x['case_id'] for x in NEW[259:]],'scope_delta':[]})
controls=[]
for label,target,mut,fp in [('direction','source direction audit','replace 200->500 family expected with r001 500->200','DIRECTION_SOURCE_CONTRACT_CONTRADICTION'),('stock_order','actual maintained driver stock order oracle','disable actual yAxis order check only','STOCK_AXIS_ORDER_CALIBRATION_FAILED'),('stock_date_sort','actual maintained driver date sort oracle','disable desc check only','STOCK_REQUEST_SORT_NOT_DESC'),('field_reason','actual maintained driver metadata reason oracle','ignore missing reference/ID mismatch only','METADATA_REASON_MISMATCH'),('region_terminal','actual maintained region driver','continue to copy/save after samples','REGION_UNDECLARED_MUTATION'),('numeric','actual maintained numeric observer','ignore value 5092 vs5093','NUMERIC_VALUE_MISMATCH'),('png_unique_IHDR','actual maintained decoder','remove duplicate IHDR rejection only','PNG_INPUT_REFUSED'),('checker_resource','actual maintained evidence checker','remove resource pairing check only','EVIDENCE_WRONG_RESOURCE'),('checker_optimization','actual maintained evidence checker','remove amount comparison only','EVIDENCE_WRONG_AMOUNT'),('resource_cleanup','actual maintained driver finally','throw first cleanup then return early','RESOURCE_CLEANUP_INCOMPLETE'),('group_cleanup','actual manager cleanup','short circuit once leader_reaped','OWN_GROUP_REMAINS')]:
 controls.append({'control_id':'S052-CONTROL/'+label,'target':target,'mutation':mut,'valid_execution_required':True,'expected_test_response':'冻结负例被错误接受使维护gate非零；不能改变输入expected或用mock预置pass','expected_fingerprint':fp,'positive_control':'同一冻结输入、未变UUT必须正确拒绝负例/接受正例','execution_failure_fingerprints_excluded':['IMPORT_FAILED','INPUT_SCHEMA_INVALID','SETUP_FAILED','CLEANUP_ERROR'],'status':'policy_frozen_UUT_not_implemented'})
dump(OUT/'sensitivity-controls-r002.json',{'schema_version':'s052_sensitivity_controls_v2','controls':controls})
nulls=[x['inventory_id'] for x in inventory['files'] if x['extension']=='.mjs' and x['current_test_counterpart'] is None]
dump(OUT/'mjs-counterpart-boundary-r002.json',{'mjs_count':58,'current_counterpart_count':49,'historical_or_unknown_count':9,'null_source_ids':nulls,'meaning':'归档有来源；current counterpart未知，不推导旧行为当前覆盖，不要求迁移全部快照'})
print(json.dumps({'plans':len(plans),'direction_corrected':sum(x['r001_invalid'] for x in direction_audit),'cases':len(NEW),'new_subcases':len(NEW)-259,'fixtures':len(FIXTURES),'null_counterparts':len(nulls)}))
