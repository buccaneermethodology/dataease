import pathlib,subprocess,json,hashlib
here=pathlib.Path(__file__).resolve().parent;adapter=here/'safe-replay-r002.py';result=[]
def hashes(directory):return {str(p.relative_to(directory)):hashlib.sha256(p.read_bytes()).hexdigest() for p in directory.rglob('*') if p.is_file()}
existing=here/'independent-replay-001';before=hashes(existing)
for name,args in [('existing-dir',['--output','independent-replay-001']),('escape',['--output','../not-allowed'])]:
 r=subprocess.run(['python3',str(adapter),*args],capture_output=True,text=True);assert r.returncode!=0;result.append({'id':name,'exit':r.returncode,'expected_error':'FileExistsError' if name=='existing-dir' else 'OUTPUT_MUST_BE_NEW_CHILD_NAME','stderr':r.stderr});assert result[-1]['expected_error'] in r.stderr
assert hashes(existing)==before
raw=adapter.read_text();bad=here/'adapter-digest-control.py';bad.write_text(raw.replace("'67e912100b0d1cb74f0a435319bb93ae29567613cadc57050388f028962e0798'","'0000000000000000000000000000000000000000000000000000000000000000'"));r=subprocess.run(['python3',str(bad),'--output','digest-failure'],capture_output=True,text=True);assert r.returncode!=0 and 'OLD_SOURCE_DIGEST_DRIFT' in r.stderr;assert json.loads((here/'digest-failure/safe-replay-result.json').read_text())['runs']==[];result.append({'id':'source-digest-mismatch','exit':r.returncode,'child_runs':0,'fingerprint':'OLD_SOURCE_DIGEST_DRIFT'})
(here/'adapter-controls-result.json').write_text(json.dumps({'results':result,'existing_output_unchanged':True},ensure_ascii=False,indent=2)+'\n');print(json.dumps({'controls':len(result),'existing_output_unchanged':True}))
