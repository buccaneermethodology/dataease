"""设计合同/fixture自检；不执行维护UUT，不将物化/结构校验称GREEN。"""
from pathlib import Path
from decimal import Decimal
import argparse,base64,copy,csv,hashlib,io,json,re,runpy,shutil,tempfile

ROOT=Path(__file__).resolve().parents[6];HERE=Path(__file__).parent;S052=HERE.parent

def main(output):
    cases=json.loads((S052/'cases-r002.json').read_text());plans=json.loads((HERE/'scenario-fixtures-r002.json').read_text())['plans'];spec=json.loads((HERE/'fixture-specs-r002.json').read_text())
    old=json.loads((S052/'cases-r001.json').read_text());oldids=[x['case_id'] for x in old['cases']];ids=[x['case_id'] for x in cases['cases']]
    assert len(ids)==len(set(ids)) and ids[:259]==oldids
    assert set(ids)=={x['case_id'] for x in spec['fixtures']}
    rows=[];corrected=[]
    for p in plans:
        source=ROOT/p['source_ref']['path'];assert hashlib.sha256(source.read_bytes()).hexdigest()==p['source_ref']['sha256']
        if 'MISSING-COLUMNS' not in p['scenario_id']:continue
        s=source.read_text();baseline=re.search(r"assertTree\(r\.baseline, '(\d+)'",s).group(1);copied=re.search(r"assertTree\(r\.sourceBeforeCopy, '(\d+)'",s).group(1)
        assert p['baseline_threshold']==p['expected']['baseline_threshold']==baseline
        assert p['copied_threshold']==p['candidate_threshold']==p['reopened_threshold']==copied
        rows.append({'scenario_id':p['scenario_id'],'source_baseline':baseline,'source_copied':copied,'new_direction_matches':True})
        if baseline=='200':corrected.append(p)
    assert len(rows)==41 and len(corrected)==20
    # 目标敏感Design反控：只改一个更正计划方向，真实源核对必须捕获。
    mutant=copy.deepcopy(corrected[0]);mutant['expected']['baseline_threshold']='500'
    direction_negative=mutant['expected']['baseline_threshold']!=re.search(r"assertTree\(r\.baseline, '(\d+)'",(ROOT/mutant['source_ref']['path']).read_text()).group(1)
    assert direction_negative
    region=next(x for x in plans if x['scenario_id']=='OBS-MAP-REGION-PROBE');raw=(ROOT/region['source_ref']['path']).read_text()
    assert raw.index("throw Error('REGION_PROBE_ONLY_NO_SAVE')")<raw.index("phase = 'baseline'")
    assert region['expected']['candidate_query_count']==region['expected']['save_count']==0
    assert len(plans)==56
    stock=next(x for x in plans if x['scenario_id']=='OBS-STOCK-LINE-MISSING-COLUMNS')
    assert stock['expected']['stock']['field_order_names']==['open','close','low','high'] and stock['expected']['stock']['max_drag_batches']==2
    field=next(x for x in plans if x['scenario_id']=='OBS-FIELD-COMPATIBILITY');assert len(field['metadata_cases'])==9
    for m in field['metadata_cases']:assert m['after']['pasteReason']==(None if m['name'] in ['loading','unreferenced_removed'] else 'fields_unavailable' if m['name'] in ['network_abort','malformed_arrays'] else 'field_incompatible')
    # 用纯物化器在两个隔离新根重放相同冻结bytes；不打开旧MVP。
    mod=runpy.run_path(str(HERE/'construct_fixtures.py'));temp=Path(tempfile.mkdtemp(prefix='s052-r002-input-validation-',dir='/private/tmp'))
    try:
        a=mod['materialize'](HERE/'fixture-specs-r002.json',temp/'A');b=mod['materialize'](HERE/'fixture-specs-r002.json',temp/'B');assert a==b
        for f in a['fixtures']:
            for x in f['files']:assert hashlib.sha256((temp/'A'/f['slot']/x['path']).read_bytes()).hexdigest()==x['sha256']
            for path in f['absent_paths']:assert not (temp/'A'/f['slot']/path).exists()
        manifest_digest=hashlib.sha256(json.dumps(a,sort_keys=True,separators=(',',':')).encode()).hexdigest()
        byid={x['case_id']:x for x in spec['fixtures']};casebyid={x['case_id']:x for x in cases['cases']}
        # 新有效checker fixture满足正文结构/身份/HTTP/code，不重用不充分旧正例。
        checker_positive=[]
        for mode in ['symbolic-csv','map-stable']:
            for variant in ['valid','legitimate_zero_query_rows']:
                cid=f'S052-EVIDENCE/{mode}/{variant}/normal';f=byid[cid];base=temp/'A'/f['slot'];events=json.loads((base/'events.json').read_text());fix=json.loads((base/'fixture.json').read_text())
                assert events['resource_id']==fix['resource_id'];assert len(events['save_load_pairs'])==1
                for wire in events['wire']:
                    assert wire['status']==200 and json.loads(wire['body'])['code']==0
                    req=json.loads(wire['request'])
                    if 'dataVisualization' in wire['url']:assert req['id']==fix['resource_id']
                    else:assert req['resourceId']==fix['resource_id']
                for mark in events['marks']:assert 0<mark['wireEnd']<=len(events['wire']) and mark['resource_id']==fix['resource_id']
                data=list(csv.DictReader((base/'fixture.csv').open()));allowed=set(fix['allowed_shops']);eligible=[r for r in data if Decimal(r['amount'])>Decimal(fix['threshold']) and r['shop'] in allowed];total=sum((Decimal(r['amount']) for r in eligible),Decimal(0));assert str(total)==('0' if variant!='valid' else '1300')
                assert casebyid[cid]['expected']['observed']['total_amount']==str(total)
                checker_positive.append({'case_id':cid,'total_amount':str(total),'matching_queries':1 if mode=='symbolic-csv' else 3,'save_load_pairs':1,'schema_identity_http_checks':True})
        for cid,c in casebyid.items():
            if cid.startswith('S052-EVIDENCE/') and '/missing_file/' in cid:assert c['expected']['exit']==2 and c['expected']['classification']=='input_error'
            if cid.startswith('S052-EVIDENCE/') and '/bad_json/' in cid:
                base=temp/'A'/byid[cid]['slot'];failed=False
                try:json.loads((base/'events.json').read_text())
                except json.JSONDecodeError:failed=True
                assert failed and c['expected']['exit']==2
        # 新encoder字节的合法格式正控：调用只读旧decoder，不当新PNG UUT GREEN。
        legacy=next((ROOT/'Dashboard/Artifacts').glob('DT_DM-478391*/S02-F01/MVP-20261027/negative-png-tools/compare_png-r001.py'));decoder=runpy.run_path(str(legacy))['png'];png_controls=[]
        for ch in ['RGB','RGBA']:
            for filt in range(5):
                cid=f'S052-PNG/{ch}-filter{filt}';base=temp/'A'/byid[cid]['slot'];left=decoder(base/'before.png');right=decoder(base/'after.png');assert left[:3]==right[:3] and left[:2]==(2,3);png_controls.append({'case_id':cid,'old_decoder_accepts_new_legal_encoding':True})
        resource_rows=[]
        for c in cases['cases']:
            if not c['case_id'].startswith('S052-OBS-RESOURCES/'):continue
            e=c['expected'];assert 'exit' in e and 'classification' in e and 'primary_error' in e and 'cleanup_errors' in e
            if c['case_id'].endswith(('body_rejection','pageerror','timeout','unknown_adapter_import')):assert e['exit']==2 and e['classification']=='execution_error' and e['execution_ok'] is False and e['primary_error'] is not None
            if c['case_id'].endswith('primary_failure_and_first_cleanup_failure'):assert e['exit']==2 and e['classification']=='cleanup_error' and len(e['cleanup_errors'])==1 and e['primary_error']['code']=='CANDIDATE_TREE_MISMATCH'
            resource_rows.append({'case_id':c['case_id'],'exit':e['exit'],'classification':e['classification'],'primary_error':e['primary_error'],'cleanup_errors':e['cleanup_errors']})
    finally:shutil.rmtree(temp)
    report={'schema_version':'s052_design_input_validation_v2','design_only':True,'maintenance_UUT_executed':False,'source_direction_rows':rows,'direction_target_control':{'positive_source_contracts':41,'mutated_direction_rejected':direction_negative,'fingerprint':'DIRECTION_SOURCE_CONTRACT_CONTRADICTION'},'region_probe_only_source_and_contract':True,'original259_preserved_in_order':True,'case_count':len(ids),'fixture_count':len(spec['fixtures']),'two_materializations_byte_identical':True,'materialized_manifest_sha256':manifest_digest,'manifest_serialization':'canonical_json sorted_keys compact ensure_ascii=true','checker_valid_constructor_controls':checker_positive,'png_encoder_controls':png_controls,'resource_oracles':resource_rows,'temporary_root_removed':not temp.exists(),'claim':'Design源/合同/数据构造一致性及旧decoder正控；不是新维护实现/GREEN/独立验收'}
    with output.open('x') as stream:json.dump(report,stream,ensure_ascii=False,indent=2);stream.write('\n')
    print(json.dumps({'cases':len(ids),'fixtures':len(spec['fixtures']),'source_directions':len(rows),'meaning':'设计输入自检通过，不是新UUT通过','tmp_removed':not temp.exists()},ensure_ascii=False))

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);a=p.parse_args();main(a.output)
