"""执行原工具的隔离合成见证。旧源码不变，原历史目录只读。"""
from pathlib import Path
import csv, hashlib, json, os, shutil, struct, subprocess, sys, tempfile, zlib

REPO = Path('/Users/xiaomei/Documents/projects/dataease')
OUT = Path(__file__).resolve().parent
MVP = next((REPO/'Dashboard/Artifacts').glob('DT_DM-478391*/S02-F01/MVP-20261027'))
results = []

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def record(cid, actual, expected, fingerprint, layer):
    results.append({'case_id':cid, 'actual':actual, 'expected':expected, 'expectation_observed':actual==expected, 'fingerprint':fingerprint, 'layer':layer, 'independent_validation':False})
def png(p,w,h,color=(10,20,30)):
    def chunk(t,b): return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b)&0xffffffff)
    p.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(b'\0'+bytes(color)*w for _ in range(h))))+chunk(b'IEND',b''))

owned = Path(tempfile.mkdtemp(prefix='s052-design-',dir='/private/tmp'))
os.chmod(owned,0o700)
try:
    comparator=MVP/'negative-png-tools/compare_png-r001.py'
    png(owned/'a.png',1,1);png(owned/'b.png',2,1);png(owned/'c.png',1,1,(10,20,31))
    for suffix,b in [('equal','a.png'),('different','c.png'),('dimensions','b.png')]:
        p=subprocess.run([sys.executable,str(comparator),str(owned/'a.png'),str(owned/b)],capture_output=True,text=True,timeout=5)
        v=json.loads(p.stdout)
        record('S052-PNG-'+suffix,{'exit':p.returncode,'sizes':v['sizes'],'different_pixels':v['different_pixels']},{'exit':0,'sizes':[[1,1],[2,1] if suffix=='dimensions' else [1,1]],'different_pixels':1 if suffix=='different' else 0},'LEGACY_DIMENSION_MISMATCH_ZERO_DIFF' if suffix=='dimensions' else 'POSITIVE_CONTROL','stdlib真实旧decoder')

    # 真实Popen进程/进程组。仅内存命令工厂替换：不执行JAR，不开放CLI任意命令。
    watcher=MVP/'fresh-runtime-tools/watch_runtime-r001.py'
    wrapper=owned/'watcher_probe.py'
    wrapper.write_text('''import json,runpy,subprocess,sys
original=subprocess.Popen
mode=sys.argv[3]
def factory(command,*a,**kw):
 if command != [sys.executable,'-c','import time; time.sleep(90)']:raise RuntimeError('UNEXPECTED_COMMAND_FACTORY_INPUT')
 if mode.startswith('natural'):
  code='import sys;sys.exit('+mode.split(':')[1]+')'
 elif mode=='signal':code='import os,signal;os.kill(os.getpid(),signal.SIGTERM)'
 else:code='import time;time.sleep(90)'
 return original([sys.executable,'-c',code],*a,**kw)
subprocess.Popen=factory
target,root=sys.argv[1:3]
simulate={'stop':'stop','term':'term','manager':'exception'}.get(mode,'timeout')
sys.argv=[target,'--root',root,'--simulate',simulate,'--lease','0.3']
ns=runpy.run_path(target,run_name='s052_legacy_probe')
raise SystemExit(ns['main']())
''')
    for mode in ['natural:0','natural:7','signal','stop','term','timeout','manager']:
        root=owned/mode.replace(':','-');root.mkdir(mode=0o700)
        proc=subprocess.run([sys.executable,str(wrapper),str(watcher),str(root),mode],capture_output=True,text=True,timeout=15)
        value=json.loads((root/'process-result.json').read_text())
        pid=value['pid']
        try:os.kill(pid,0);exists=True
        except ProcessLookupError:exists=False
        natural=mode.startswith('natural') or mode=='signal'
        exp_reason='child_exited' if natural else {'stop':'explicit_stop','term':'parent_signal','timeout':'lease_expired','manager':'parent_error'}[mode]
        rc=int(mode.split(':')[1]) if mode.startswith('natural') else -15
        record('S052-WATCH-'+mode,{'outer_exit':proc.returncode,'reason':value['reason'],'child_returncode':value['returncode'],'reaped':value['child_reaped'],'pid_alive':exists},{'outer_exit':2 if mode=='manager' else 0,'reason':exp_reason,'child_returncode':rc,'reaped':True,'pid_alive':False},'LEGACY_NATURAL_FAILURE_OUTER_ZERO' if mode=='natural:7' else 'LEGACY_RESULT_CONTROL','真实Python子进程，显式命令工厂seam')

    # root定位只通过cwd镜像，checker源码逐字执行，无源码变换。
    mirror=owned/'mirror'; dst=mirror/'Dashboard/Artifacts/DT_DM-478391-s052/S02-F01/MVP-20261027'; evidence=dst/'evidence'; fixtures=dst/'runtime-fixtures'
    evidence.mkdir(parents=True);fixtures.mkdir()
    keys=['id','amount','shop','longitude','latitude','end_longitude','end_latitude']
    with (fixtures/'TeaMaterialExtended-r001.csv').open('w') as f:
        writer=csv.DictWriter(f,keys);writer.writeheader();writer.writerow(dict(zip(keys,['1','600','果元店','1','2','3','4'])))
    fields=[{'originName':k,'dataeaseName':k} for k in keys]
    tree={'logic':'and','items':[{'value':'500'}]}
    canvas={i:{'id':i,'type':'heat-map','customFilter':tree} for i in ['7520741153101058048','7520752064427724800']}
    def ui(mismatch=False,empty=False):
        row={'longitude':1,'latitude':2,'amount':599 if mismatch else 600,'details':[{'id':'1','shop':'果元店','amount':600}]}
        query={'upstream':'/chartData/getData','status':200,'request':json.dumps({'type':'symbolic-map','customFilter':tree}),'body':json.dumps({'code':0,'data':{'data':{'sourceFields':fields,'detailFields':[],'fields':[],'tableRow':[row]}}})}
        return {'wire':([] if empty else [query])+[{'upstream':'/updateCanvas','request':json.dumps({'canvasViewInfo':canvas})},{'upstream':'/findById','body':json.dumps({'data':{'canvasViewInfo':canvas}})}],'marks':[{'name':'hard_reopened500','diagnostic':{'clipboard':None}}],'pageErrors':[]}
    def maps(mismatch=False,empty=False):
        wire=[];marks=[]
        for name,typ in [('heat_stable_reopened','heat-map'),('flow_stable_reopened','flow-map'),('flow_corrected_stable_reopen','flow-map')]:
            row={'longitude':1,'latitude':2,'end_longitude':3,'end_latitude':4,'amount':599 if mismatch else 600}
            req={'type':typ,'customFilter':tree}
            wire.append({'url':'/chartData/getData','status':200,'request':json.dumps(req),'body':json.dumps({'code':0,'data':{'data':{'sourceFields':fields,'fields':[],'detailFields':[],'tableRow':[row]}}})})
            marks.append({'name':name,'wireEnd':len(wire),'diagnostic':{'source':{'tree':tree},'clipboard':None}})
        if not empty:
            wire.extend([{'url':'/updateCanvas','request':json.dumps({'canvasViewInfo':canvas}),'body':'{"code":0}'},{'url':'/findById','body':json.dumps({'code':0,'data':{'canvasViewInfo':canvas}})}])
        marks.append({'name':'symbolic_restored_hard_reopen','diagnostic':{'clipboard':None}})
        return {'wire':wire,'marks':marks,'errors':[]}
    (evidence/'RuntimeMapStable-heat-A-r001.png').write_bytes(b'synthetic-equal-png-bytes');(evidence/'RuntimeMapStable-heat-B-r001.png').write_bytes(b'synthetic-equal-png-bytes')
    for kind,tool,filename,build in [('CSV','check-ui-csv-r001.py','SymbolicFreshUi-wire-r001.json',ui),('MAP','check-map-stable-r001.py','RuntimeMapStable-events-r001.json',maps)]:
        for variation in ['valid','mismatch','empty']:
            for optimize in [False,True]:
                (evidence/filename).write_text(json.dumps(build(mismatch=variation=='mismatch',empty=variation=='empty')))
                args=[sys.executable]+(['-O'] if optimize else [])+[str(MVP/'fresh-runtime-tools'/tool)]
                p=subprocess.run(args,cwd=mirror,capture_output=True,text=True,timeout=5)
                expected_exit=1 if variation=='mismatch' and not optimize else 0
                actual={'exit':p.returncode,'success_stdout': bool(p.stdout.strip()) and p.returncode==0,'assertion_failure':'AssertionError' in p.stderr}
                record(f'S052-{kind}-{variation}-'+('O' if optimize else 'normal'),actual,{'exit':expected_exit,'success_stdout':expected_exit==0,'assertion_failure':expected_exit==1},'LEGACY_OPTIMIZED_FALSE_SUCCESS' if variation=='mismatch' and optimize else 'LEGACY_EMPTY_OBSERVATION_SUCCESS' if variation=='empty' else 'POSITIVE_CONTROL','旧checker原字节+自有合成镜像fixture')
    # 当前模板的折叠语义 + 旧diag原片段。这里是适配域反例，不称真实浏览器。
    legacy=MVP/'runtime-state-tools/observe-area-missing-columns-r008.js'
    line=next(x for x in legacy.read_text().splitlines() if x.startswith('const diag ='))
    node=owned/'diag.mjs'
    node.write_text('''const parse=JSON.parse;let opened=false;const calls=[];
const page={getByTestId(id){return {locator(name){return {async textContent(){calls.push('pre-read');if(!opened)throw Error('FOLDED_PRE_ABSENT');return '{"fieldsReady":true}'}}},getByRole(name){return {async click(){calls.push('summary-click');opened=true}}}}}};
'''+line+''';
let folded;try{await diag();folded='UNEXPECTED_SUCCESS'}catch(e){folded=e.message}
await page.getByTestId('chart-filter-copy-diagnostic').getByRole('summary').click();
const expanded=await diag();console.log(JSON.stringify({folded,expanded,calls}));
''')
    p=subprocess.run(['node',str(node)],capture_output=True,text=True,timeout=5)
    if p.returncode:raise RuntimeError('NODE_PROBE_EXECUTION_FAILURE:'+p.stderr[:400])
    v=json.loads(p.stdout)
    record('S052-OBS-folded-diagnostic',v,{'folded':'FOLDED_PRE_ABSENT','expanded':{'fieldsReady':True},'calls':['pre-read','summary-click','pre-read']},'LEGACY_READ_REQUIRES_EXPANSION','真实旧diag片段+显式page适配域，非产品浏览器')
finally:
    shutil.rmtree(owned)
report={'schema_version':'s052_baseline_probe_v1','source_refs':[{'path':str(p.relative_to(REPO)),'sha256':sha(p)} for p in [MVP/'fresh-runtime-tools/watch_runtime-r001.py',MVP/'fresh-runtime-tools/check-ui-csv-r001.py',MVP/'fresh-runtime-tools/check-map-stable-r001.py',MVP/'negative-png-tools/compare_png-r001.py',MVP/'runtime-state-tools/observe-area-missing-columns-r008.js']], 'root_locator_transform':'无源码变换；CSV/map旧相对cwd glob在自有镜像目录定位合成证据；watcher仅内存Popen命令工厂seam', 'temporary_root_removed':not owned.exists(),'results':results,'all_expected_observed':all(x['expectation_observed'] for x in results),'claim':'旧合同实际行为的有界探针；不证明历史误判、维护修复、独立验收或真实浏览器'}
(OUT/'baseline-probes-r001.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'observations':len(results),'all_expected_observed':report['all_expected_observed'],'temporary_root_removed':report['temporary_root_removed']}))
raise SystemExit(0 if report['all_expected_observed'] else 1)
