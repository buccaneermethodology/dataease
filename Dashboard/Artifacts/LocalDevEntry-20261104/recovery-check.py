from pathlib import Path
import os,subprocess,json,time,datetime,signal
service=Path('/Users/xiaomei/opt/dataease3.0');out=Path('/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/LocalDevEntry-20261104/recovery-checks.json')
def pid(port):
 r=subprocess.run(['/usr/sbin/lsof','-nP','-t','-iTCP:'+str(port),'-sTCP:LISTEN'],capture_output=True,text=True);return sorted(set(int(x) for x in r.stdout.split()))
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
result={'started_at':now(),'before':{str(p):pid(p) for p in [7070,8100,3307,6379]},'checks':[]}
owned=json.loads((service/'app-last-start.json').read_text())['started']['frontend'];assert result['before']['7070']==[owned],'only this task frontend may be stopped'
cmd=subprocess.check_output(['ps','-p',str(owned),'-o','args='],text=True);assert '/core/core-frontend/node_modules/vite/bin/vite.js' in cmd
result['stopped_task_owned_frontend']=owned;result['stop_at']=now();os.kill(owned,signal.SIGTERM)
seen_down=False;recovered=[]
for attempt in range(180):
 current=pid(7070)
 if not current:seen_down=True
 if current and current!=[owned]:recovered=current;break
 time.sleep(1)
result['recovered_at']=now();result['after']={str(p):pid(p) for p in [7070,8100,3307,6379]}
result['checks']=[{'case':'frontend_really_exited','pass':seen_down},{'case':'natural_launchagent_recovery','pass':bool(recovered),'new_frontend_pids':recovered},{'case':'existing_backend_database_cache_pids_preserved','pass':all(result['before'][str(p)]==result['after'][str(p)] for p in [8100,3307,6379])}]
if recovered:
 log=service/'logs/autostart.log';before=log.read_bytes()
 for _ in range(2):subprocess.run(['/usr/bin/python3',str(service/'dataease-service.py'),'ensure'],check=True)
 result['checks'].append({'case':'healthy_ensure_idempotent_no_terminal_bridge','pass':pid(7070)==recovered and log.read_bytes()==before})
result['ended_at']=now();out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps(result,ensure_ascii=False));assert all(c['pass'] for c in result['checks'])
