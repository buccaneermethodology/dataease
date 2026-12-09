import json, hashlib, difflib, re, subprocess
from pathlib import Path
from collections import Counter
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from markdown_it import MarkdownIt
root=Path(__file__).resolve().parents[6]
base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s051'
out=Path(__file__).parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
load=lambda p:json.loads(p.read_text())
report={'checks':[],'failures':[]}
def check(ok,label,**data):
    report['checks'].append({'check':label,'pass':bool(ok),**data})
    if not ok:report['failures'].append({'check':label,**data})
manifest_path=base/'final-state-snapshot-r001/manifest.json';manifest=load(manifest_path)
check(sha(manifest_path)=='5435070bc0defd901cff8fa65c19870d59179a04f83150e861d7c68ce20fb828','pinned_snapshot')
for ref in load(base/'final-state-package-r001/card.json')['base_context_refs']:check(sha(root/ref['path'])==ref['sha256'],'card_bound_input',path=ref['path'])
candidate={x['path']:x for x in load(base/'candidate-r002/manifest.json')['files']}
parts=[];closure=[];layers=Counter();tracked=Counter();added=[]
for row in manifest['files']:
    p=root/row['path'];snap=root/row['snapshot'];layers[row['layer']]+=1
    check(sha(p)==sha(snap)==row['sha256'] and p.stat().st_size==row['bytes'],'current_snapshot_bytes',path=row['path'])
    before=root/row['before_snapshot'] if row['before_exists'] else None
    if before:check(sha(before)==sha(root/row['before_source'])==row['before_sha256'],'before_and_origin',path=row['path'])
    if row['layer']=='implementation':
        check(row['sha256']==candidate[row['path']]['sha256'],'15_implementation_unchanged_since_delta',path=row['path'])
        actual=subprocess.run(['git','ls-files','--error-unmatch','--',row['path']],cwd=root,capture_output=True).returncode==0
        check(actual==(row['git_state']=='tracked'),'actual_git_tracking',path=row['path'])
        tracked[row['git_state']]+=1
        if not row['before_exists']:added.append(row['path'])
    text=''.join(difflib.unified_diff((before.read_text() if before else '').splitlines(keepends=True),p.read_text().splitlines(keepends=True),fromfile='a/'+row['path'] if before else '/dev/null',tofile='b/'+row['path']))
    parts.append(text)
    if row['layer']=='state_and_closeout':closure.append(text)
check(layers=={'implementation':15,'state_and_closeout':22},'37_objects_15_plus_22',layers=dict(layers))
check(tracked=={'tracked':7,'untracked':8} and len(added)==2,'git_inventory_7_8_added2',tracked=dict(tracked),added=added)
check(''.join(parts)==(base/'final-state-snapshot-r001/full-session.patch').read_text(),'entire_full_session_patch')
check(''.join(closure)==(base/'final-state-snapshot-r001/closure.patch').read_text(),'entire_closure_patch')
for key in ['closure_patch','full_session_patch','implementation_manifest']:
    ref=manifest[key];check(sha(root/ref['path'])==ref['sha256'],'snapshot_reference',key=key)
frozen=base/'validation-package-r002'; prior_inputs=load(frozen/'manifest.json')['files']
def prior_content(name):
    row=next(r for r in prior_inputs if r['path']==name)
    p=frozen/row['frozen_path'];check(sha(p)==row['digest']['value'],'r002_frozen_baseline',path=name)
    return p.read_text()
ledger=load(root/'Dashboard/Artifacts/Stage-Plan-SP-007/findings-ledger.json')
old_ledger=json.loads(prior_content('Dashboard/Artifacts/Stage-Plan-SP-007/findings-ledger.json'))
closed=[r['id'] for r in ledger['findings'] if r['closed']]
old_closed=[r['id'] for r in old_ledger['findings'] if r['closed']]
check(len(ledger['findings'])==ledger['denominator']==24 and len(set(x['id'] for x in ledger['findings']))==24,'original_24_unique')
check(len(closed)==ledger['closed_count']==ledger['completed_repair_count']==20 and set(closed)-set(old_closed)=={'CR-15'} and len(old_closed)==19,'closed19_plus_CR15_equals20',closed=closed)
check([r['id'] for r in ledger['findings'] if not r['closed']]==['CR-21','CR-22','CR-23','CR-24'],'original_remaining_four')
owners=Counter(r['owner_session'] for r in ledger['findings'] if r['closed'])
check(owners=={'DE-EXEC-S047':4,'DE-EXEC-S048':6,'DE-EXEC-S049':4,'DE-EXEC-S050':5,'DE-EXEC-S051':1},'20_unique_owner_distribution',owners=dict(owners))
for now,old in zip(ledger['findings'],old_ledger['findings']):
    if now['id']!='CR-15':check(now==old,'other23_findings_unchanged_since_delta',id=now['id'])
qac=ledger['qac_dispositions'];check(sorted(k for k,v in qac.items() if v['closed'])==['QAC-02','QAC-04','QAC-05','QAC-06','QAC-07'],'bounded_qac_set')
for key,value in old_ledger['qac_dispositions'].items():check(qac[key]==value,'earlier_qac_unchanged_since_delta',id=key)
check(ledger['lifecycle_status']=='doing' and ledger['execution_authorized'],'parent_ledger_active')
def rows(text):
    return {line.split('|')[1].strip():line for line in text.splitlines() if line.startswith('|') and re.match(r'\| (?:DE-EXEC-|DE-QUALITY-|SP-)',line)}
session_text=(root/'Dashboard/Sessions.md').read_text();current_rows=rows(session_text);prior_rows=rows(prior_content('Dashboard/Sessions.md'))
check(set(current_rows)==set(prior_rows),'session_inventory_unchanged')
other_changed=[key for key in current_rows if key!='DE-EXEC-S051' and current_rows[key]!=prior_rows[key]]
check(not other_changed,'other_session_rows_unchanged_since_delta',changed=other_changed)
for key,status in [('DE-EXEC-S051','done'),('DE-EXEC-S052','todo'),('DE-EXEC-S053','todo')]:
    cells=[x.strip() for x in current_rows[key].split('|')[1:-1]]
    check(cells[5]==status,'actual_session_lifecycle',id=key,status=cells[5])
    if key=='DE-EXEC-S051':check(cells[:5]==[x.strip() for x in prior_rows[key].split('|')[1:-1]][:5],'S051_TSP_unique_owner_unchanged')
bi=(root/'Dashboard/Big_Ideas.md').read_text();bi_rows=rows(bi);old_bi_rows=rows(prior_content('Dashboard/Big_Ideas.md'))
check(all(v==old_bi_rows[k] for k,v in bi_rows.items() if k not in ['DE-QUALITY-BI01','SP-007']),'other_BI_SP_rows_unchanged')
for key in ['DE-QUALITY-BI01','SP-007']:check('| doing |' in bi_rows[key],'parent_BI_SP_doing',id=key)
scope_old_rows=rows((base/'final-state-snapshot-r001/before/Dashboard/Sessions.md').read_text())
snapshot_diff=[k for k,v in current_rows.items() if scope_old_rows.get(k)!=v]
report['baseline_explanation']={'relative_to_old_S050_snapshot_changed_rows':snapshot_diff,'relative_to_r002_reviewed_current_other_rows':other_changed,'meaning':'旧S050冻结快照尚写待绑定，S050既有result-r002的吸收已在r002当前状态中；并非S051新增处置或新范围。'}
decisions=(root/'Dashboard/Decisions.md').read_text();check(decisions.startswith(prior_content('Dashboard/Decisions.md')),'decisions_append_only_since_delta')
check(decisions.startswith((base/'final-state-snapshot-r001/before/Dashboard/Decisions.md').read_text()),'decisions_append_only_since_S050_snapshot')
progress=root/'Dashboard/Artifacts/Stage-Plan-SP-007/Progress.md';html_path=progress.with_suffix('.html');text=progress.read_text();html=html_path.read_text()
rendered=MarkdownIt('commonmark',{'html':False}).enable('table').render(text)
start=html.index('</p>')+4
check(html[start:]==rendered+'</main></html>\n','full_MD_to_HTML_exact_body')
check(sha(progress) in html,'HTML_declared_MD_digest')
class Links(HTMLParser):
    def __init__(self):super().__init__();self.links=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a':self.links.extend(v for k,v in attrs if k=='href')
links=Links();links.feed(html);broken=[]
for href in links.links:
    url=urlsplit(href)
    p=Path(unquote(url.path));p=p if p.is_absolute() else progress.parent/p
    if url.scheme or not p.exists():broken.append(href)
check(len(links.links)==30 and not broken,'30_local_Progress_links',count=len(links.links),broken=broken)
static=load(base/'progress-static-readback-r003.json')
check(static['browser_display']==static['keyboard']==static['viewport_390px']=='not_verified','Progress_unverified_layers_preserved')
check(static['source']['sha256']==sha(progress) and static['html']['sha256']==sha(html_path),'static_readback_exact_sources')
check([x['href'] for x in static['links']]==links.links,'static_link_sequence_exact')
post=load(base/'post-closeout-readback-r001.json')
for key in ['snapshot','progress_static','scope_audit']:check(sha(root/post[key]['path'])==post[key]['sha256'],'post_closeout_ref',key=key)
check(post['snapshot_files']==37 and post['implementation_files']==15 and post['ledger_closed_count']==20 and post['Goal_status']=='active' and post['independent_final_state']=='pending','post_closeout_axes')
def refs(value):
    if isinstance(value,dict):
        if isinstance(value.get('path'),str) and isinstance(value.get('sha256'),str) and re.fullmatch('[a-f0-9]{64}',value['sha256']):yield value
        for v in value.values():yield from refs(v)
    elif isinstance(value,list):
        for v in value:yield from refs(v)
for row in manifest['files']:
    if row['layer']=='state_and_closeout' and row['path'].endswith('.json'):
        for ref in refs(load(root/row['path'])):
            p=Path(ref['path']);p=p if p.is_absolute() else root/p
            check(p.is_file() and sha(p)==ref['sha256'],'final_json_durable_ref',source=row['path'],path=ref['path'])
language=load(base/'closeout-language-r001.json')
check(language['sha256']==sha(base/'closeout-r001.md') and language['exit']==0 and language['verdict']=='PASS','actual_closeout_language_binding')
delta=load(base/'implementation-delta-r003.json')
check(delta['status']=='actual_closeout' and delta['closed_CR_total']==20 and delta['original_denominators']['currently_closed']==19,'implementation_delta_original19_current20_separate')
check(delta['files']==load(base/'candidate-r002/manifest.json')['files'],'implementation_delta_15_file_inventory')
check(not (root/'Dashboard/tools/session_registry.py').exists(),'no_registry_claim')
check(not Path('/Users/xiaomei/.codex/skills/dashboard-governance/examples/contracts/dashboard_governance_contract.json').exists(),'portable_example_physically_missing')
check(subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()=='b7edf94903f4b26d5124294ee51febb5ca1135a5','unchanged_git_HEAD')
report['summary']={'checks':len(report['checks']),'failures':len(report['failures']),'objects':37,'implementation':15,'state_and_closeout':22,'closed_findings':20,'previous_closed':19,'newly_closed':['CR-15'],'bounded_QAC07':True,'S051':'done','S052':'todo','S053':'todo','parent':'active/doing','progress_links':30,'browser_keyboard_390':'not_verified','tracked_implementation':7,'untracked_implementation':8,'session_added':2,'deleted':0,'renamed':0,'baseline_explanation':report['baseline_explanation']}
(out/'recompute-final-result-r001.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report['summary'],ensure_ascii=False))
if report['failures']:print(json.dumps(report['failures'],ensure_ascii=False));raise SystemExit(1)
