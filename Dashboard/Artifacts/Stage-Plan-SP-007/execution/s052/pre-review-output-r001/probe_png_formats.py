"""独立encoder产生2x3多色像素，旧decoder正控；不调用旧decoder生成预期。"""
from pathlib import Path
import struct,zlib,subprocess,sys,json,hashlib
OUT=Path(__file__).parent;ROOT=Path('/Users/xiaomei/Documents/projects/dataease');legacy=next((ROOT/'Dashboard/Artifacts').glob('DT_DM-478391*/S02-F01/MVP-20261027/negative-png-tools/compare_png-r001.py'));fixtures=OUT/'png-fixtures';fixtures.mkdir(exist_ok=True)
def chunk(t,b):return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b)&0xffffffff)
def paeth(a,b,c):
 p=a+b-c;distance=[abs(p-a),abs(p-b),abs(p-c)];return [a,b,c][distance.index(min(distance))]
def encode(channels,filter):
 rows=[bytes((x*41+y*31+k*17+5)%256 for x in range(2) for k in range(channels)) for y in range(3)];raw=b'';prev=bytes(2*channels)
 for row in rows:
  encoded=[]
  for i,value in enumerate(row):
   a=row[i-channels] if i>=channels else 0;b=prev[i];c=prev[i-channels] if i>=channels else 0
   pred=[0,a,b,(a+b)//2,paeth(a,b,c)][filter];encoded.append((value-pred)&255)
  raw+=bytes([filter])+bytes(encoded);prev=row
 header=chunk(b'IHDR',struct.pack('>IIBBBBB',2,3,8,2 if channels==3 else 6,0,0,0))
 return b'\x89PNG\r\n\x1a\n'+header+chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b'')
results=[]
for channels in [3,4]:
 before=fixtures/f'{channels}-filter0.png';before.write_bytes(encode(channels,0))
 for filter in range(5):
  after=fixtures/f'{channels}-filter{filter}.png';after.write_bytes(encode(channels,filter))
  for opt in [False,True]:
   p=subprocess.run([sys.executable]+(['-O'] if opt else [])+[str(legacy),str(before),str(after)],capture_output=True,text=True,timeout=3);v=json.loads(p.stdout)
   results.append({'case_id':f'OLD-PNG/{channels}-filter{filter}/'+('O' if opt else 'normal'),'exit':p.returncode,'sizes':v['sizes'],'different_pixels':v['different_pixels'],'expected_observed':p.returncode==0 and v['sizes']==[[2,3],[2,3]] and v['different_pixels']==0,'layer':'独立stdlib encoder / 真实旧decoder'})
base=encode(3,0);duplicate=fixtures/'duplicate-IHDR.png';duplicate.write_bytes(base[:33]+base[8:33]+base[33:])
for opt in [False,True]:
 p=subprocess.run([sys.executable]+(['-O'] if opt else [])+[str(legacy),str(fixtures/'3-filter0.png'),str(duplicate)],capture_output=True,text=True,timeout=3);v=json.loads(p.stdout)
 results.append({'case_id':'OLD-PNG/duplicate-IHDR/'+('O' if opt else 'normal'),'exit':p.returncode,'different_pixels':v['different_pixels'],'old_accepts_duplicate_IHDR':p.returncode==0 and v['different_pixels']==0,'layer':'独立构造两个同值IHDR，仅作旧格式拒绝缺口见证，不称修复GREEN'})
report={'schema_version':'s052_independent_png_probe_v1','legacy_sha256':hashlib.sha256(legacy.read_bytes()).hexdigest(),'results':results,'positive_controls':20,'all_positive_expected_observed':all(x['expected_observed'] for x in results if 'expected_observed' in x),'new_tool_executed':False}
(OUT/'png-format-probe-r001.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'positive_controls':20,'all_positive_expected_observed':report['all_positive_expected_observed'],'duplicate_IHDR_accepted_both_modes':all(x['old_accepts_duplicate_IHDR'] for x in results if 'old_accepts_duplicate_IHDR' in x)}))
