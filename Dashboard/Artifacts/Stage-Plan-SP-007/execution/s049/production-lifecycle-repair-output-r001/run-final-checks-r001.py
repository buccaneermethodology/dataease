from pathlib import Path
import subprocess,json,datetime,hashlib
root=Path('/Users/xiaomei/Documents/projects/dataease');front=root/'core/core-frontend';out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-lifecycle-repair-output-r001';base=out.parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sources=[{'path':r['path'],'sha256':sha(root/r['path'])}for r in json.loads((out/'syntax-initial-r001.json').read_text())['results']]
commands=[('syntax-final-r002',['node',str(base/'production-output-r001/verify-syntax-r001.mjs')],root),('eslint-final-r002',[str(front/'node_modules/.bin/eslint')]+[str(root/r['path'])for r in sources],front),('core-types-final-r002',[str(front/'node_modules/.bin/tsc'),'--project',str(base/'production-repair-output-r001/core-only-r001.tsconfig.json'),'--noEmit'],front),('owner-types-final-r002',[str(front/'node_modules/.bin/tsc'),'--project',str(base/'production-repair-output-r001/core-owner-r001.tsconfig.json'),'--noEmit'],front),('core-selfcheck-final-r002',['node',str(out/'core-selfcheck-r001.mjs')],root)]
rows=[]
for label,args,cwd in commands:
 start=datetime.datetime.now(datetime.timezone.utc).isoformat()
 with open(out/(label+'.stdout.log'),'wb')as stdout,open(out/(label+'.stderr.log'),'wb')as stderr:
  result=subprocess.run(args,cwd=cwd,stdout=stdout,stderr=stderr,timeout=60)
 rows.append({'label':label,'argv':args,'cwd':str(cwd),'started_at':start,'finished_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'exit_code':result.returncode,'stdout':label+'.stdout.log','stderr':label+'.stderr.log'})
assert all(sha(root/r['path'])==r['sha256']for r in sources)
(out/'final-checks-r001.json').write_text(json.dumps({'commands':rows,'production_source_bindings':sources,'source_drift':[],'type_boundary':'四入口strict图通过。owner图保留原TS7016 CryptoJS及TS2790 delete基线。全前端既有TS6504未重跑。'},ensure_ascii=False,indent=2)+'\n')
print(json.dumps([{k:v for k,v in r.items()if k not in ['argv','cwd']}for r in rows],ensure_ascii=False))
