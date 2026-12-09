from pathlib import Path
import json,hashlib,datetime
B=Path(__file__).resolve().parent;R=B.parents[3];W=R/'.kym-tco/dataease-quality-remediation'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
paths={}
def add(p,kind):
 if p.is_file() and not p.is_symlink():paths[str(p.relative_to(R))]=kind
for p in B.rglob('*'):
 if p.is_file() and 'validation' not in p.relative_to(B).parts and '__pycache__' not in p.parts and p.name!='delivery-manifest.json':add(p,'task_artifact')
for p in ['Dashboard/README.md','Dashboard/Artifacts/README.md','Dashboard/Big_Ideas.md','Dashboard/Decisions.md','Dashboard/Artifacts/Stage-Plan-SP-007/README.md']:add(R/p,'dashboard_navigation_delta')
for p in [W/'tco/models/quality-rebuild-r001.json',W/'tco/proposals/quality-rebuild-r001.json',W/'source-inputs-tco-rebuild-r001.json',R/'.kym-tco/runtime/source-ledgers/quality-tco-rebuild-r001.json']:add(p,'task_artifact')
for p in (W/'reports/tco-rebuild-r001').rglob('*'):add(p,'task_artifact')
c=json.loads((R/'Dashboard/Artifacts/Stage-Plan-SP-007/KYM-Rebuild-r001/source-catalog.json').read_text())
for entry in c['by_source_id'].values():
 for p in [R/entry['manifest_path'],R/entry['snapshot_path']]:add(p,'read_only_source_reference')
 for chunk in json.loads((R/entry['manifest_path']).read_text()).get('chunks',[]):add(W/chunk['ref'],'read_only_source_reference')
for item in json.loads((W/'source-inputs-tco-rebuild-r001.json').read_text())['inputs']:
 for row in item['source']['refs']:
  p=R/row['path']
  if str(p.relative_to(R)) not in paths:add(p,'read_only_source_reference')
base=R/'Dashboard/Artifacts/Stage-Plan-SP-007/KYM-TCO-Current-r001/progress.json';add(base,'read_only_progress_baseline')
# 原progress的直接引用用于独立校验，不复制其派生为本轮实现。
d=json.loads(base.read_text())
for side in ['before','after']:
 for row in d[side].values():
  if row:add(R/row['path'],'read_only_progress_baseline')
items=[{'path':p,'kind':kind,'sha256':sha(R/p),'bytes':(R/p).stat().st_size} for p,kind in sorted(paths.items())]
manifest={'schema':'quality_tco_delivery_manifest.v1','created_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'task_id':'TCO-Rebuild-20261123','goal_status':'paused','candidate_state':'candidate_not_approved','cli_complete_package':'policy_blocked_protected_projection_ledger_read_and_missing_registered_kym_r007','browser_validation':'not_observed','inventory_scope':'本轮作者文件及5面Dashboard限定改动；只读来源和旧模型/进度基线单列，不把全仓既有dirty diff当本轮成果。','excluded_from_self_digest':['delivery-manifest.json自身','validation目录由独立reviewer另行绑定','任务自身观察记录在DE-GOV-003/data/tasks，仅追加不改被冻结材料'],'items':items}
(B/'delivery-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');print('交付清单',len(items),'文件')
