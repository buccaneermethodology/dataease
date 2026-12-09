"""仅将冻结fixture-spec物化到全新目录；不实现/调用维护UUT，不生成pass结果。"""
from pathlib import Path
import argparse,base64,hashlib,json

def materialize(spec_path, output):
    spec=json.loads(spec_path.read_text())
    output.mkdir(mode=0o700,parents=False,exist_ok=False)
    manifest=[]
    for item in spec['fixtures']:
        slot=output/item['slot'];slot.mkdir(mode=0o700)
        entries=[]
        for name,body in item['files'].items():
            relative=Path(name)
            if relative.is_absolute() or '..' in relative.parts:raise ValueError('FIXTURE_PATH_ESCAPE')
            file=slot/relative;file.parent.mkdir(parents=True,exist_ok=True)
            raw=base64.b64decode(body['content']) if body['encoding']=='base64' else body['content'].encode('utf-8')
            with file.open('xb') as stream:stream.write(raw)
            entries.append({'path':name,'sha256':hashlib.sha256(raw).hexdigest(),'serialization':'raw_bytes'})
        manifest.append({'case_id':item['case_id'],'slot':item['slot'],'files':entries,'absent_paths':item['absent_paths']})
    result={'schema_version':'s052_materialized_fixtures_v2','spec_sha256':hashlib.sha256(spec_path.read_bytes()).hexdigest(),'serialization':'raw_bytes','fixtures':manifest}
    with (output/'manifest.json').open('x') as stream:json.dump(result,stream,ensure_ascii=False,indent=2);stream.write('\n')
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--spec',type=Path,default=Path(__file__).with_name('fixture-specs-r002.json'));parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args();result=materialize(args.spec,args.output)
    print(json.dumps({'fixture_count':len(result['fixtures']),'output':str(args.output),'claim':'数据物化，不是UUT执行或通过'}))
