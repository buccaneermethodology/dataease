import difflib,hashlib,json,datetime
from pathlib import Path
repo=Path.cwd();base=repo/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=base/'builder-output-r001';card=json.loads((base/'builder-package-r001/card.json').read_text());before=json.loads((base/'builder-before-r001/manifest.json').read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();frozen=[]
for label in ['design-output-r001/delivery-manifest-r001.json','design-output-r002/delivery-manifest-r002.json']:
 for row in json.loads((base/label).read_text())['files']:
  p=repo/row['path'];assert sha(p)==row['sha256'],row['path'];frozen.append({'path':row['path'],'sha256':row['sha256'],'pass':True})
for row in before['files']:
 if row['exists']:assert sha(repo/row['snapshot'])==row['sha256']
fixed=[]
for ref in card['base_context_refs']:
 if any(ref['path']==s or s.endswith('/') and ref['path'].startswith(s) for s in card['write_scope']):continue
 assert sha(repo/ref['path'])==ref['sha256'],ref['path'];fixed.append(ref)
paths=[]
for s in card['write_scope']:
 if s.startswith('Dashboard/'):continue
 p=repo/s
 if p.is_dir():paths.extend(sorted(f for f in p.rglob('*') if f.is_file()))
 elif p.is_file():paths.append(p)
records=[];patch=[]
for p in paths:
 rel=str(p.relative_to(repo));old=next((r for r in before['files'] if r['path']==rel),None);old_text=(repo/old['snapshot']).read_text() if old and old['exists'] else '';new=p.read_text();records.append({'path':rel,'sha256':sha(p),'serialization':'raw_bytes','bytes':p.stat().st_size,'before_exists':bool(old and old['exists']),'before_sha256':old.get('sha256') if old else None,'changed':old_text!=new});patch.extend(difflib.unified_diff(old_text.splitlines(keepends=True),new.splitlines(keepends=True),fromfile='before/'+rel,tofile='candidate/'+rel))
(out/'candidate.patch').write_text(''.join(patch));report={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'frozen_delivery_records':len(frozen),'frozen_delivery_unique':len({r['path'] for r in frozen}),'protected_card_refs':fixed,'before_snapshots_unchanged':True,'frozen_delivery_records_unchanged':True,'files':records};(out/'source-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'files':len(records),'frozen':len(frozen),'protected':len(fixed),'patch_sha256':sha(out/'candidate.patch')}))
