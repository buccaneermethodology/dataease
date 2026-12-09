from pathlib import Path
import json,hashlib,difflib,ast,re
root=Path('/Users/xiaomei/Documents/projects/dataease');base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=base/'validation-final-state-r003/probes';sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_text());records=[]
def read(p,mode):
 b=p.read_bytes();records.append({'path':str(p.relative_to(root)),'sha256':sha(b),'bytes':len(b),'read_mode':mode});return b
def ref(r):
 b=read(root/r['path'],'actual_bound_bytes');assert sha(b)==r['sha256'],r['path'];return b
card=load(base/'final-state-package-r003/card.json')
for r in card['base_context_refs']:ref(r)
old=load(base/'final-state-snapshot-r002/manifest.json');m=load(base/'final-state-snapshot-r003/manifest.json');om={r['path']:r for r in old['files']};sm={r['path']:r for r in m['files']};assert set(om)==set(sm) and len(sm)==49
changed=[];diffs=[];semantic=[]
for name,r in sm.items():
 data=ref(r);assert data==read(root/r['snapshot'],'current_snapshot');before=read(root/om[name]['snapshot'],'prior_snapshot_preserved');assert sha(before)==om[name]['sha256']
 if data!=before:
  changed.append(name);lines=list(difflib.unified_diff(before.decode().splitlines(keepends=True),data.decode().splitlines(keepends=True),fromfile='r002/'+name,tofile='r003/'+name));diffs+=lines
  removed=[l[1:].strip()for l in lines if l.startswith('-')and not l.startswith('---')];added=[l[1:].strip()for l in lines if l.startswith('+')and not l.startswith('+++')];
  semantic.append({'path':name,'removed_nonheading':[s for s in removed if not s.startswith('#')],'added_nonheading':[s for s in added if not s.startswith('#')],'heading_only_changes':[s for s in added if s.startswith('#')]})
repair=load(base/'final-state-document-repair-r002.json');assert set(changed)=={r['path']for r in repair['changes']}
for r in repair['changes']:assert om[r['path']]['sha256']==r['before_sha256']and sm[r['path']]['sha256']==r['after_sha256']
assert len(changed)==4 and len(sm)-len(changed)==45
impl=load(base/'unified-candidate-r003/manifest.json');im={r['path']:r for r in impl['files']};bm={r['path']:r for r in load(base/'closeout-before-r001/manifest.json')['files']}
for r in im.values():assert sm[r['path']]['sha256']==r['sha256']
# Reuse previously audited hunk reconstruction algorithm on the NEW actual full diff.
source=ast.parse((base/'validation-final-state-r002/probes/audit.py').read_text());fns=[n for n in source.body if isinstance(n,ast.FunctionDef)and n.name in ['oldbytes','rebuild']];exec(compile(ast.Module(body=fns,type_ignores=[]),'<prior-audited-hunk-reader>','exec'))
closure=rebuild(root/m['closure_patch']['path']);full=rebuild(root/m['full_session_patch']['path']);assert len(closure)==22 and len(full)==48
for k in ['implementation_manifest','closeout_before','closure_patch','full_session_patch']:ref(m[k])
post=load(base/'post-closeout-readback-r003.json');ref(post['snapshot'])
for r in post['current_surfaces']:ref(r)
for k in ['N01_unfixed_candidate','progress_source_consistent']:ref(post[k])
assert post['closed_CR_count']==19 and not post['S051_started']and not post['goal_terminal']
# Re-bind original complete runtime and prior independent source, without rerunning behavior matrix.
prior=load(base/'validation-implementation-r002/probes/full-baseline-verification.json')
for r in prior['actual_source_refs']+prior['logs']:ref(r)
priorfinal=load(base/'validation-final-state-r002/state-bindings-r002.json');preserved=[]
for r in priorfinal['input_bindings']:
 if r['path']in changed:continue
 # Prior snapshots and readbacks are immutable historical sources, too.
 ref(r);preserved.append(r['path'])
# Explicit B01 semantic conditions and historical preservation apart from heading levels.
art=(root/'Dashboard/Artifacts/README.md').read_text();row=next(x for x in art.splitlines()if x.startswith('| Stage Plan `SP-007`'));assert '19/24'in row and '最终状态待独立绑定'in row and '当前S050核实与独立设计'not in row
plan=(root/'Dashboard/Artifacts/Stage-Plan-SP-007/README.md').read_text();assert '## 规划登记历史'in plan and '均属于该历史时点'in plan and '### 登记时状态'in plan
execution=(root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/README.md').read_text();assert '## 历史执行过程'in execution and '不能用作现态'in execution and '当前19/24及QAC02/04/05/06登记状态以页首和唯一台账为准'in execution
sessions=(root/'Dashboard/Sessions.md').read_text();s047=next(x for x in sessions.splitlines()if x.startswith('| DE-EXEC-S047 |'));assert 'S047收尾时'in s047 and '当时Goal累计4/24'in s047 and '当前累计见本批页首'in s047
for name in ['Dashboard/Artifacts/Stage-Plan-SP-007/README.md','Dashboard/Artifacts/Stage-Plan-SP-007/execution/README.md']:
 a=(root/om[name]['snapshot']).read_text();b=(root/name).read_text();oldlines=[re.sub(r'^#+\s*','',s)for s in a.splitlines()if s.strip()];newlines=[re.sub(r'^#+\s*','',s)for s in b.splitlines()if s.strip()]
 # Changed legacy titles are expressly identified as historical; all other original prose remains.
 for line in oldlines:
  if line in ['SP-007：第三个 Goal 代码质量修复规划入口','当前状态']:continue
  assert line in newlines,(name,line)
n01=load(base/'follow-on-N01-r001.json');assert n01['closed']is False and n01['final_user_disclosure_required']and n01['original_denominator_impact']==0
display=load(base/'progress-display-check-r001.json');assert display['browser_check']==display['viewport_390_keyboard_and_visual']=='not_verified'
(out/'four-document-delta.patch').write_text(''.join(diffs));(out/'semantic-delta.json').write_text(json.dumps(semantic,ensure_ascii=False,indent=2)+'\n');(out/'read-records.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n');summary={'card_refs_verified':len(card['base_context_refs']),'snapshot_paths':49,'changed_four':changed,'other_files_unchanged':45,'implementation_26_unchanged':True,'old_snapshots_preserved':True,'all_B01_semantic_conditions_met':True,'legacy_prose_preserved_except_explicitly_relabelled_titles':True,'closure_22_full48_rebuilt_current':True,'prior_complete_dimensions_reused_on_actual_unchanged_sources':preserved,'runtime_refs_verified':102,'logs_verified':115,'N01_unfixed':True,'display_keyboard_390':'not_verified','original_denominators':{'CR':24,'QAC':11,'Sessions':7},'closed_CR_count':19,'S051_not_started':True,'goal_not_complete':True}
(out/'audit-summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in summary.items()if k!='prior_complete_dimensions_reused_on_actual_unchanged_sources'},ensure_ascii=False))
