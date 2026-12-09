"""真实OS/旧watcher的有界Design控制；不实现新manager。仅signal自建PGID。"""
from pathlib import Path
import argparse,hashlib,json,os,secrets,shutil,signal,subprocess,sys,tempfile,time

ROOT=Path(__file__).resolve().parents[6];HERE=Path(__file__).parent
LEGACY=next((ROOT/'Dashboard/Artifacts').glob('DT_DM-478391*/S02-F01/MVP-20261027/fresh-runtime-tools/watch_runtime-r001.py'))

def absent(pid):
    try:os.kill(pid,0);return False
    except ProcessLookupError:return True
def bounded_wait_absent(pid,seconds=3):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        if absent(pid):return True
        time.sleep(.02)
    return absent(pid)

def run(output):
    work=Path(tempfile.mkdtemp(prefix='s052-r002-process-',dir='/private/tmp'));os.chmod(work,0o700)
    nonce=secrets.token_hex(16);sentinel=None;owned=[];rows=[]
    try:
        sentinel=subprocess.Popen([sys.executable,'-c','import time;time.sleep(8)'],start_new_session=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        # 自然0带同组子孙：Popen和grandchild由此factory创建；nonce与PGID回读是本次所有权证据。
        slot=work/'slot';slot.mkdir(mode=0o700);receipt=work/'member.json';wrapper=work/'legacy_wrapper.py'
        grandchild="import json,os,sys,time;from pathlib import Path;Path(sys.argv[1]).write_text(json.dumps({'pid':os.getpid(),'pgid':os.getpgrp(),'nonce':sys.argv[2]}));time.sleep(4)"
        leader="import subprocess,sys,time;from pathlib import Path;p=subprocess.Popen([sys.executable,'-c',"+repr(grandchild)+",sys.argv[1],sys.argv[2]]);end=time.monotonic()+1\nwhile not Path(sys.argv[1]).exists() and time.monotonic()<end:time.sleep(.01)\nraise SystemExit(0)"
        wrapper.write_text("import json,os,runpy,signal,subprocess,sys\nfrom pathlib import Path\noriginal=subprocess.Popen\ndef custom_term(*a):pass\ndef custom_int(*a):pass\nsignal.signal(signal.SIGTERM,custom_term);signal.signal(signal.SIGINT,custom_int);os.umask(0o022)\nlegacy,slot,receipt,nonce,restore=sys.argv[1:]\ndef factory(command,*a,**kw):\n if command != [sys.executable,'-c','import time; time.sleep(90)']:raise RuntimeError('FACTORY_INPUT_REFUSED')\n return original([sys.executable,'-c',"+repr(leader)+",receipt,nonce],*a,**kw)\nsubprocess.Popen=factory\nsys.argv=[legacy,'--root',slot,'--simulate','timeout','--lease','0.3']\nns=runpy.run_path(legacy,run_name='s052_design_probe');exit=ns['main']()\nmask=os.umask(0o022);Path(restore).write_text(json.dumps({'term_handler_restored':signal.getsignal(signal.SIGTERM) is custom_term,'int_handler_restored':signal.getsignal(signal.SIGINT) is custom_int,'umask_after':oct(mask)}))\nraise SystemExit(exit)\n")
        proc=subprocess.Popen([sys.executable,str(wrapper),str(LEGACY),str(slot),str(receipt),nonce,str(work/'restore.json')],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
        owned.append(proc)
        stdout,stderr=proc.communicate(timeout=3)
        value=json.loads((slot/'process-result.json').read_text());identity=json.loads((slot/'process-identity.json').read_text());member=json.loads(receipt.read_text())
        pid=member['pid'];pgid=identity['process_group']
        proof=member['nonce']==nonce and member['pgid']==pgid and os.getpgid(pid)==pgid
        if not proof:raise RuntimeError('OWN_GROUP_PROOF_FAILED_NO_SIGNAL')
        rows.append({'id':'NATURAL_ZERO_OWN_DESCENDANT','execution_ok':True,'legacy_outer_exit':proc.returncode,'application_returncode':value['returncode'],'leader_reaped':value['child_reaped'],'own_descendant_alive':not absent(pid),'own_descendant_same_generation_proof':proof,'target_fingerprint':'NATURAL_LEADER_REAP_LEAVES_OWN_DESCENDANT','legacy_handlers_and_umask':json.loads((work/'restore.json').read_text()),'sentinel_alive':sentinel.poll() is None})
        os.killpg(pgid,signal.SIGTERM)
        rows[-1]['owned_descendant_absent_after_finally_control']=bounded_wait_absent(pid)
        if not rows[-1]['owned_descendant_absent_after_finally_control']:raise RuntimeError('OWN_DESCENDANT_CLEANUP_FAILED')
        # 独立OS原语正控：仅自建独立session、已握手ready的进程，TERM无效后KILL。
        ready=work/'ignore-ready'
        code="import signal,time;from pathlib import Path;signal.signal(signal.SIGTERM,signal.SIG_IGN);Path("+repr(str(ready))+").write_text('ready');time.sleep(4)"
        child=subprocess.Popen([sys.executable,'-c',code],start_new_session=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);owned.append(child)
        end=time.monotonic()+1
        while not ready.exists() and time.monotonic()<end:time.sleep(.01)
        if not ready.exists() or os.getpgid(child.pid)!=child.pid:raise RuntimeError('TERM_CONTROL_SETUP_FAILED')
        os.killpg(child.pid,signal.SIGTERM)
        try:child.wait(timeout=.15);term_ignored=False
        except subprocess.TimeoutExpired:term_ignored=True
        if term_ignored:os.killpg(child.pid,signal.SIGKILL)
        child.wait(timeout=1)
        try:os.killpg(child.pid,0);empty=False
        except ProcessLookupError:empty=True
        rows.append({'id':'OWN_GROUP_TERM_KILL_OS_CONTROL','execution_ok':True,'term_ignored':term_ignored,'raw_returncode':child.returncode,'leader_reaped':child.poll() is not None,'group_empty':empty,'sentinel_alive':sentinel.poll() is None,'claim':'真实OS原语控制，不是新manager GREEN'})
    finally:
        # 只回收本次Popen；已自然退出的group只有nonce握手成员证明仍有效才可signal。
        if 'member' in locals() and 'pgid' in locals() and not absent(member['pid']):
            if member['nonce']==nonce and os.getpgid(member['pid'])==pgid:
                try:os.killpg(pgid,signal.SIGKILL)
                except ProcessLookupError:pass
                bounded_wait_absent(member['pid'])
        for process in owned:
            if process.poll() is None:
                if os.getpgid(process.pid)==process.pid:
                    try:os.killpg(process.pid,signal.SIGKILL)
                    except ProcessLookupError:pass
                else:process.kill()
                process.wait(timeout=2)
        sentinel_alive_before_owner_cleanup=sentinel is not None and sentinel.poll() is None
        if sentinel is not None and sentinel.poll() is None:sentinel.terminate();sentinel.wait(timeout=2)
        shutil.rmtree(work)
    report={'schema_version':'s052_process_design_controls_v2','legacy_ref':{'path':str(LEGACY.relative_to(ROOT)),'sha256':hashlib.sha256(LEGACY.read_bytes()).hexdigest(),'serialization':'raw_bytes'},'rows':rows,'sentinel_alive_before_owner_cleanup':sentinel_alive_before_owner_cleanup,'sentinel_reaped_after_owner_cleanup':sentinel.poll() is not None,'owned_root_removed':not work.exists(),'not_new_UUT':True,'all_target_observations':len(rows)==2 and rows[0]['legacy_outer_exit']==0 and rows[0]['application_returncode']==0 and rows[0]['own_descendant_alive'] and rows[0]['legacy_handlers_and_umask']=={'term_handler_restored':False,'int_handler_restored':False,'umask_after':'0o77'} and rows[1]['raw_returncode']==-9 and rows[1]['group_empty'] and sentinel_alive_before_owner_cleanup}
    with output.open('x') as stream:json.dump(report,stream,ensure_ascii=False,indent=2);stream.write('\n')
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);a=p.parse_args();v=run(a.output);print(json.dumps({'all_target_observations':v['all_target_observations'],'owned_root_removed':v['owned_root_removed'],'new_manager_executed':False}));raise SystemExit(0 if v['all_target_observations'] else 1)
