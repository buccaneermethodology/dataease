from pathlib import Path
import json,hashlib,re,subprocess
from markdown_it import MarkdownIt
root=Path('/Users/xiaomei/Documents/projects/dataease');base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=base/'validation-final-state-r002/probes';sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_text());records=[]
def read(p,mode):
 b=p.read_bytes();records.append({'path':str(p.relative_to(root)),'sha256':sha(b),'bytes':len(b),'read_mode':mode});return b
def ref(r):
 b=read(root/r['path'],'bound_source_bytes');assert sha(b)==r['sha256'],r['path'];return b
card=load(base/'final-state-package-r002/card.json')
for r in card['base_context_refs']:ref(r)
m=load(base/'final-state-snapshot-r002/manifest.json');impl=load(base/'unified-candidate-r003/manifest.json');before=load(base/'closeout-before-r001/manifest.json');bm={r['path']:r for r in before['files']};im={r['path']:r for r in impl['files']};sm={r['path']:r for r in m['files']};assert len(sm)==49
for r in m['files']:
 b=ref(r);assert b==read(root/r['snapshot'],'snapshot_bytes') and len(b)==r['bytes']
for r in impl['files']:assert sm[r['path']]['sha256']==r['sha256'];assert sha((root/r['after_snapshot']).read_bytes())==r['sha256']
assert len(im)==26 and sum(r['git_state']=='tracked'for r in im.values())==5 and sum(r['git_state']=='untracked'for r in im.values())==21 and sum(not r['before_exists']for r in im.values())==13
actual_tracked=set(subprocess.check_output(['git','ls-files','--',*im],cwd=root,text=True).splitlines());assert actual_tracked=={r['path']for r in im.values()if r['git_state']=='tracked'}
def oldbytes(name):
 if name in im:
  r=im[name];return read(root/r['before_snapshot'],'implementation_before')if r['before_exists']else b''
 r=bm.get(name);return ref({'path':r['snapshot'],'sha256':r['sha256']})if r and r['before_exists']else b''
def rebuild(p):
 lines=read(p,'full_patch_semantic_and_byte_review').decode().splitlines(keepends=True);i=0;rebuilt=[]
 while i<len(lines):
  if lines[i].strip()=='':i+=1;continue
  assert lines[i].startswith('--- '),(i,lines[i]);name=lines[i+1][4:].strip().removeprefix('b/');i+=2;before=oldbytes(name).decode().splitlines(keepends=True);result=[];pos=0
  while i<len(lines)and lines[i].startswith('@@'):
   z=re.match(r'@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@',lines[i]);a,b,c,d=z.groups();a=int(a);b=int(b or 1);d=int(d or 1);offset=a-1 if b else a;result+=before[pos:offset];pos=offset;i+=1;bc=dc=0
   while i<len(lines)and not lines[i].startswith(('@@','--- ')):
    l=lines[i]
    if l=='\n':break
    i+=1
    assert l[0]in ' +-'
    if l[0]in ' -':assert before[pos]==l[1:],(name,pos);pos+=1;bc+=1
    if l[0]in ' +':result.append(l[1:]);dc+=1
   assert(bc,dc)==(b,d),(name,bc,dc,b,d)
  result+=before[pos:];assert ''.join(result).encode()==(root/name).read_bytes(),name;rebuilt.append(name)
 return rebuilt
closure=rebuild(root/m['closure_patch']['path']);full=rebuild(root/m['full_session_patch']['path']);expected={name for name in sm if oldbytes(name)!=(root/name).read_bytes()};assert set(full)==expected;assert len(full)==len(set(full))
for k in ['implementation_manifest','closeout_before','closure_patch','full_session_patch']:ref(m[k])
post=load(base/'post-closeout-readback-r002.json');ref(post['snapshot'])
for r in post['current_surfaces']:ref(r)
for k in ['N01_unfixed_candidate','progress_source_consistent']:ref(post[k])
# Exact complete Markdown derivation, and every emitted local HTML link.
md=read(root/'Dashboard/Artifacts/Stage-Plan-SP-007/Progress.md','progress_full_semantics').decode();html=read(root/'Dashboard/Artifacts/Stage-Plan-SP-007/Progress.html','progress_html_static').decode();render=MarkdownIt('commonmark').enable('table').render(md);body=html.split('</p>',1)[1].rsplit('</main>',1)[0];assert body.strip()==render.strip(),'FULL_MARKDOWN_HTML_DRIFT';assert sha(md.encode())in html
links=re.findall(r'href="([^"]+)"',html);assert len(links)==14
for link in links:assert (root/'Dashboard/Artifacts/Stage-Plan-SP-007'/link).exists(),link
# Canonical 24-row reconciliation and immutable behavior sources from independent implementation verdict.
ledger=load(root/'Dashboard/Artifacts/Stage-Plan-SP-007/findings-ledger.json');opcm=load(base/'original-plan-coverage-r003.json');assert len(ledger['findings'])==ledger['denominator']==len(opcm['rows'])==24;assert sum(r['closed']for r in ledger['findings'])==ledger['closed_count']==19;assert {r['id']for r in ledger['findings']}=={r['id']for r in opcm['rows']}
for a,b in zip(ledger['findings'],opcm['rows']):assert a['id']==b['id']and a['closed']==b['ledger_closed']
for r in opcm['sources']:ref(r)
qac=[k for k,v in ledger['qac_dispositions'].items()if v['closed']];assert set(qac)=={'QAC-02','QAC-04','QAC-05','QAC-06'}
for item in ledger['findings']:
 if item['owner_session']=='DE-EXEC-S050':ref(item['independent_review'])
binding=load(base/'validation-implementation-r002/state-bindings-r002.json')
for r in binding['inputs']:ref(r)
fullcheck=load(base/'validation-implementation-r002/probes/full-baseline-verification.json')
for r in fullcheck['actual_source_refs']:ref(r)
for r in fullcheck['logs']:ref(r)
assert binding['full57']['passed']==57 and binding['S049']['passed']==733
old=load(base/'final-state-snapshot-r001/manifest.json');delta=[r['path']for r in m['files']if next(x for x in old['files']if x['path']==r['path'])['sha256']!=r['sha256']];assert set(delta)=={'Dashboard/Big_Ideas.md','Dashboard/Sessions.md',str((base/'original-plan-coverage-r003.json').relative_to(root))}
(out/'read-records.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n');summary={'snapshot_files_verified':49,'implementation_unchanged':26,'state_closeout_files':23,'tracked':5,'untracked':21,'new_this_session':13,'deleted':0,'renamed':0,'closure_patch_files_rebuilt':len(closure),'full_session_patch_files_rebuilt':len(full),'all_changed_files_reconstructed':True,'card_refs_verified':len(card['base_context_refs']),'html_exact_full_markdown_derivation':True,'local_links_verified':14,'browser_keyboard_390':'not_verified','closed_CR':19,'original_CR':24,'closed_QAC':qac,'original_QAC':11,'Sessions':7,'full57_733_bound_unchanged':True,'actual_runtime_refs_verified':len(fullcheck['actual_source_refs']),'complete_logs_verified':len(fullcheck['logs']),'r001_to_r002_changed_paths':delta}
(out/'audit-summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print(json.dumps(summary,ensure_ascii=False))
