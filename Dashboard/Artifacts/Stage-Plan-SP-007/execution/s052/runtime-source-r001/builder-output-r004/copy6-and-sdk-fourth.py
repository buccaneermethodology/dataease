"""本卡一次性6文件补种和一次SDK标准调用；结构化读取，不替换旧脚本文本。"""
from pathlib import Path
import datetime,hashlib,json,shutil,subprocess
REPO=Path('/Users/xiaomei/Documents/projects/dataease')
BASE=REPO/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-source-r001'
OUT=BASE/'builder-output-r004'
CONTRACT=BASE/'cache-recovery-r003/completion-contract.json'
EXPECTED='ce3945554541f6dd9daa34d2bf204d06cda0b15820fe4ecbb5289eb3ae4ea36b'
def h(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
if h(CONTRACT)!=EXPECTED:raise RuntimeError('frozen contract drift')
c=json.loads(CONTRACT.read_bytes());sr=c['supplement_manifest_ref'];sp=REPO/sr['path']
if h(sp)!=sr['sha256']:raise RuntimeError('supplement manifest drift')
s=json.loads(sp.read_bytes());root=Path(c['root']);rows=[]
if s['file_count']!=6 or len(s['files'])!=6:raise RuntimeError('not exact fixed6')
for x in s['files']:
 src=Path(x['path']);rel=Path(x['relative_to_private_m2']);dst=root/'m2'/rel
 if rel.is_absolute() or '..' in rel.parts or src.is_symlink() or not src.is_file() or src.stat().st_size!=x['bytes'] or h(src)!=x['sha256']:raise RuntimeError('supplement source/path mismatch')
 existed=dst.exists()
 if existed:
  if dst.is_symlink() or not dst.is_file() or h(dst)!=x['sha256']:raise RuntimeError('different existing target')
 else:
  dst.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
  shutil.copy2(src,dst)
 if h(dst)!=x['sha256']:raise RuntimeError('copy mismatch')
 rows.append({**x,'target':str(dst),'existed_before':existed,'target_sha256':h(dst),'action':'reused_same_SHA' if existed else 'copied_exact_bytes'})
(OUT/'supplement-copy-manifest.json').write_text(json.dumps({'at_utc':now(),'file_count':6,'files':rows,'source_metadata_changed':False,'copied_full_m2':False},ensure_ascii=False,indent=2)+'\n')
cmd=c['commands_not_run'][0];started=now()
(OUT/'SDK-INSTALL-command.json').write_text(json.dumps({'argv':cmd['argv'],'cwd':cmd['cwd'],'env_exact':cmd['env_exact'],'env_inherit':False,'started_at':started,'executor':'/root/s052_independent_builder'},ensure_ascii=False,indent=2)+'\n')
with open(cmd['output_stdout'],'x') as stdout,open(cmd['output_stderr'],'x') as stderr:
 p=subprocess.Popen(cmd['argv'],cwd=cmd['cwd'],env=cmd['env_exact'],stdout=stdout,stderr=stderr)
 (OUT/'SDK-INSTALL-live-process.json').write_text(json.dumps({'pid':p.pid,'started_at':started,'stage':'SDK-INSTALL-r004'})+'\n')
 code=p.wait()
(OUT/'SDK-INSTALL-exit.json').write_text(json.dumps({'pid':p.pid,'started_at':started,'finished_at':now(),'exit':code,'stage':'SDK-INSTALL-r004','backend_executed':False},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'copied6':True,'stage':'SDK-INSTALL-r004','exit':code,'backend_executed':False,'stdout':cmd['output_stdout'],'stderr':cmd['output_stderr']},ensure_ascii=False))
raise SystemExit(code)
