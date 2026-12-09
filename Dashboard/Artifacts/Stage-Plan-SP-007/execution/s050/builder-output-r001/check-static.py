import datetime,json,subprocess
from pathlib import Path
root=Path.cwd();out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/builder-output-r001';frontend=root/'core/core-frontend';audit=json.loads((out/'source-audit.json').read_text());production=[r['path'].removeprefix('core/core-frontend/') for r in audit['files'] if '/src/' in r['path']];code=[r['path'].removeprefix('core/core-frontend/') for r in audit['files'] if r['path'].endswith(('.ts','.mjs'))];commands=[([str(frontend/'node_modules/.bin/eslint'),*production],frontend),([str(frontend/'node_modules/.bin/prettier'),'--check',*code],frontend),(['git','diff','--check','--',*[r['path'] for r in audit['files']]],root)];results=[]
for argv,cwd in commands:
 r=subprocess.run(argv,cwd=cwd,capture_output=True,text=True);results.append({'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'argv':argv,'cwd':str(cwd),'exit':r.returncode,'stdout':r.stdout,'stderr':r.stderr});assert r.returncode==0,r.stderr+r.stdout
(out/'static-checks.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'checks':len(results),'passed':len(results)}))
