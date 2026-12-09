from pathlib import Path
import json,copy,hashlib,datetime
B=Path(__file__).resolve().parent;R=B.parents[3];W=R/'.kym-tco/dataease-quality-remediation'
def read(p):return json.loads(p.read_text())
def ref(p):return {'path':str(p.relative_to(R)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
def save(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
basep=R/'Dashboard/Artifacts/Stage-Plan-SP-007/KYM-TCO-Current-r001/progress.json';base=read(basep);m=read(W/'tco/models/quality-rebuild-r001.json');old=read(W/'tco/models/quality-current-r001.json');now=datetime.datetime.now(datetime.timezone.utc);event_time=now.isoformat();cutoff=(now+datetime.timedelta(microseconds=1)).isoformat();projection=ref(B/'projection-ledger.json');intent=ref(B/'source-user.md');d=copy.deepcopy(base)
d.update(snapshot_id='quality-tco-rebuild-r001',cutoff=cutoff,tasks=['TCO-Rebuild-20261123'],base_progress=ref(basep),before=copy.deepcopy(base['after']),after={'model':ref(W/'tco/models/quality-rebuild-r001.json'),'coverage':ref(W/'tco/proposals/quality-rebuild-r001.json'),'report':None});d['included_stages']=base['included_stages']+['TCO详化'];d['excluded_stages']=base['excluded_stages']
for item in d['items']:
 state=item['events'][-1]['after'] if item['events'] else 'unknown';item['events'].append({'task_id':'TCO-Rebuild-20261123','stage':'TCO详化','observed_at':event_time,'before':state,'after':state,'outcome':'no_change','summary':'本轮仅展开TCO及图文，原任务处置事实保持；旧聚合M到新叶子见projection-ledger，不新增产品执行或修复。','evidence_refs':[intent,projection]})
allnew=[]
for p in m['target_profiles']:
 for req in p['requirements']:
  rid='KYM-'+req['source_requirement_ref'];allnew.append(rid);d['requirements'].append({'id':rid,'text':req['title'],'m1_ids':req['node_ids'],'disposition':'retained','reason':'最新KYM要求作为本轮详细模型的来源条款保留；原24CR/11QAC单独原样保留，不合为新的产品完成分母。','evidence_refs':[projection,ref(W/'kym/drafts/goal-rebuild-r001.json')]})
d['items'].append({'id':'item-tco-explanation','m1_ids':[n['id'] for n in m['nodes'] if n['node_kind']=='m1'],'title':'整理26个M的功能解释、流程与IPO阅读底表','acceptance':'仅文档产物：26定义/7Profile/25源要求映射及图文一致可追溯，原产品运行无新增。','requirement_ids':allnew,'owner':'本轮TCO建模与独立阅读稿审查','next_step':'供用户审阅；原Goal恢复仍需单独指令，CLI登记与真实浏览器限制保留。','events':[{'task_id':'TCO-Rebuild-20261123','stage':'TCO详化','observed_at':event_time,'before':'unknown','after':'partial','outcome':'forward','summary':'详细模型与底表已生成，等待实际阅读页和独立最终审查；只代表本轮文档贡献，不升级产品Coverage。','evidence_refs':[projection,ref(B/'reader-data.json')]}]})
d['changes']=[]
for kind,rows,olds in [('node',m['nodes'],old['nodes']),('profile',m['target_profiles'],old['target_profiles'])]:
 a={x['id']:x for x in olds};z={x['id']:x for x in rows}
 for nid in sorted(set(a)|set(z)):
  if a.get(nid)!=z.get(nid):d['changes'].append({'kind':kind,'id':nid,'reason':'从旧聚合15能力显式拆为最新KYM的26单功能，并新增6切片/保留长期Profile；这是模型表达与关联变化，不是运行进度。','evidence_refs':[projection,intent]})
save(B/'progress.json',d);print('progress保留',len(base['items']),'历史项，',len(base['requirements']),'原子义务；追加25源条款及1文档贡献项。')
