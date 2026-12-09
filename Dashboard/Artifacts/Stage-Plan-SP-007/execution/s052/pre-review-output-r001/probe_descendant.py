"""独立有界旧watcher子孙漏收反例；只用自有Python进程组，finally兜底。"""
from pathlib import Path
import hashlib,json,os,signal,subprocess,sys,tempfile,time,shutil
REPO=Path('/Users/xiaomei/Documents/projects/dataease');OUT=Path(__file__).parent
legacy=next((REPO/'Dashboard/Artifacts').glob('DT_DM-478391*/S02-F01/MVP-20261027/fresh-runtime-tools/watch_runtime-r001.py'))
root=Path(tempfile.mkdtemp(prefix='s052-independent-descendant-',dir='/private/tmp'));os.chmod(root,0o700)
manager=None;pgid=None;childpid=None;report={'layer':'真实Python进程/旧watcher，合成命令工厂seam，不启动JAR/数据库','legacy_sha256':hashlib.sha256(legacy.read_bytes()).hexdigest(),'execution_ok':False}
try:
 slot=root/'slot';slot.mkdir(mode=0o700);pidfile=root/'grandchild.pid'
 child_code="import subprocess,sys;from pathlib import Path;p=subprocess.Popen([sys.executable,'-c','import time;time.sleep(4)']);Path(sys.argv[1]).write_text(str(p.pid));sys.exit(7)"
 wrapper=root/'wrapper.py'
 wrapper.write_text("import runpy,subprocess,sys\noriginal=subprocess.Popen\npidfile=sys.argv[3]\ndef factory(command,*a,**kw):\n if command != [sys.executable,'-c','import time; time.sleep(90)']: raise RuntimeError('UNEXPECTED_FACTORY_COMMAND')\n return original([sys.executable,'-c',"+repr(child_code)+",pidfile],*a,**kw)\nsubprocess.Popen=factory\ntarget,slot=sys.argv[1:3]\nsys.argv=[target,'--root',slot,'--simulate','timeout','--lease','0.3']\nns=runpy.run_path(target,run_name='probe');raise SystemExit(ns['main']())\n")
 manager=subprocess.Popen([sys.executable,str(wrapper),str(legacy),str(slot),str(pidfile)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
 stdout,stderr=manager.communicate(timeout=5)
 value=json.loads((slot/'process-result.json').read_text());identity=json.loads((slot/'process-identity.json').read_text());pgid=identity['process_group'];childpid=int(pidfile.read_text())
 os.kill(childpid,0);group=os.getpgid(childpid)
 report.update({'execution_ok':True,'outer_exit':manager.returncode,'reason':value['reason'],'leader_returncode':value['returncode'],'leader_reaped':value['child_reaped'],'grandchild_alive_before_owner_cleanup':True,'grandchild_same_owned_process_group':group==pgid,'legacy_term_sent':value['term_sent'],'legacy_kill_sent':value['kill_sent'],'fingerprint':'NATURAL_LEADER_REAP_LEAVES_OWN_DESCENDANT','target_observed':value['returncode']==7 and value['child_reaped'] and group==pgid})
finally:
 if manager and manager.poll() is None:manager.kill();manager.wait(timeout=3)
 if pgid:
  try:os.killpg(pgid,signal.SIGTERM)
  except ProcessLookupError:pass
 # Child is bounded to 4s even when normal finally is interrupted. Check actual group disappearance.
 deadline=time.monotonic()+5
 while childpid and time.monotonic()<deadline:
  try:os.kill(childpid,0)
  except ProcessLookupError:break
  time.sleep(.05)
 try:
  if childpid:os.kill(childpid,0)
  report['grandchild_absent_after_owner_cleanup']=childpid is None
 except ProcessLookupError:report['grandchild_absent_after_owner_cleanup']=True
 shutil.rmtree(root);report['owned_root_removed']=not root.exists()
 (OUT/'descendant-probe-r001.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(report,ensure_ascii=False))
