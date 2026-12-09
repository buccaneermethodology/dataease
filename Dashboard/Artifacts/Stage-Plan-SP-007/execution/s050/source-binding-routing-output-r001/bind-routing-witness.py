import datetime
import difflib
import gzip
import hashlib
import json
import os
from pathlib import Path
import tempfile

root = Path.cwd().resolve()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'source-binding-routing-output-r001'
sha_bytes = lambda value: hashlib.sha256(value).hexdigest()
sha = lambda p: sha_bytes(p.read_bytes())
ref = lambda p: {'path':str(p.relative_to(root)), 'sha256':sha(p), 'bytes':p.stat().st_size}
load = lambda p: json.loads(p.read_text())
trace = load(session/'source-binding-source-trace-r001.json')
old_delivery = load(session/'source-binding-output-r001/delivery-manifest.json')
before = load(session/'source-binding-output-r001/before-manifest.json')
protected = {}
for entry in [*old_delivery['files'], *before['candidate_22'], *before['protected_sources'], *trace['sources']]:
    p = root / entry['path']
    assert p.is_file(), entry['path']
    assert sha(p) == entry['sha256'], ('PROTECTED_DRIFT', entry['path'])
    protected[entry['path']] = ref(p)
for name, expected in {'source-binding-design-r001.md':'e52731a82cfd1fdf2e3ccd67ccf73c259e4b70e290277860a47f5392cdef254e','source-binding-cases-r001.json':'6cefafd4b1e66b549e6e97eb1a294446f754f685c19f2308a35411367fc1a87d','source-binding-source-trace-r001.json':'b32a52c5b306a81e3ec5ae0aed0ee311e43b6e2def3306b056b2883b96fc20a5','source-binding-output-r001/delivery-manifest.json':'066d580feb05d6a42259c4f0d2a4fd94669c74eb4f7401516c12fc6773f495c6'}.items():
    p=session/name; assert sha(p)==expected; protected[str(p.relative_to(root))]=ref(p)

reports = []
folder = Path('core/core-frontend/tests/quality/s049-paste-reliability')
for mode, tree_name, expected_exit in [('healthy-default','healthy-tree',0),('weak-unhooked','weak-tree',0),('weak-hooked','weak-tree',2)]:
    tree = out/tree_name
    summary = load(out/(mode+'.json'))
    run = load(out/(mode+'-run.json'))
    packed = (out/(mode+'.report.json.gz')).read_bytes()
    full_bytes = gzip.decompress(packed)
    full = json.loads(full_bytes)
    row = full['results'][0]
    assert summary['exit'] == run['exit'] == expected_exit
    assert full['total_registry'] == 733 and full['selected'] == 1
    assert summary['parent_unchanged'] is True
    assert summary['source_drift'] == full['source_drift'] == []
    assert summary['parent_source']['sha256']=='77f257b4767f11beef33c1918aa5e77c9095902c9c8e74a346751cca47757c09'
    fingerprint=sha_bytes(json.dumps(full['test_source_refs'],ensure_ascii=False,separators=(',',':')).encode())
    assert fingerprint==summary['test_source_fingerprint']==full['test_source_fingerprint']
    assert sha_bytes(packed)==summary['report']['compressed_sha256']
    mappings=[]
    for role, entries in [('row.source_refs',row['source_refs']),('test_source_refs',full['test_source_refs'])]:
        for entry in entries:
            rel=entry['path']; assert not Path(rel).is_absolute() and '..' not in Path(rel).parts and 's049-source-binding-controls-' not in rel
            filename=tree/rel
            if mode=='weak-unhooked' and rel==str(folder/'check.mjs'):
                filename=out/'variant-sources/check-unhooked.mjs'
            assert sha(filename)==entry['sha256'], (mode,role,rel)
            mappings.append({'role':role,'runtime_relative_path':rel,'runtime_sha256':entry['sha256'],'persistent_snapshot':ref(filename)})
    controls=row.get('observations',{}).get('s048_source_binding_controls')
    if mode=='healthy-default':
        assert controls['executed']==controls['passed']==23
        assert controls['tested_helper']['sha256']==sha(tree/folder/'s048-source-binding.mjs')
    elif mode=='weak-unhooked':
        assert controls is None
    else:
        assert controls['executed']==4 and controls['passed']==3
        assert row['error']['message']=='SB-004-UNKNOWN-BYTE:MISSING_REJECTION'
        assert row['execution_verdict']=='error' and row['business_red'] is False and row['behavior_verdict']=='not_observed'
        assert controls['results'][-1]['input_sha256']==summary['actual_source_sha256']
        assert controls['tested_helper']['sha256']==sha(tree/folder/'s048-source-binding.mjs')
    if controls:
        assert controls['cleanup']['temp_removed'] is True
        assert controls['fixture_new_sha256']=='e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc'
        assert controls['source_refs']==[entry for entry in controls['source_refs'] if 's049-source-binding-controls-' not in entry['path']]
    child_counts=None
    if mode!='weak-hooked':
        child=row['observations']['report']
        assert len(child['results'])==39
        subtraces=sum(len(item['observations']['subtraces']) for item in child['results'])
        assert subtraces==184
        evolution=next(item for item in child['results'] if item['id']=='S048-QUALITY-EXTENSION')
        trials=next(item for item in evolution['observations']['subtraces'] if item['label']=='dependency-evolution-positive-and-negative')['trials']
        assert len(trials)==9 and all(item['exit']!=0 and ('EVOLUTION_' in item['stderr'] or 'ENOENT' in item['stderr']) for item in trials)
        child_counts={'cases':39,'subtraces':184,'evolution_rejections':9}
    reports.append({'id':mode,'run_record':ref(out/(mode+'-run.json')),'result_summary':ref(out/(mode+'.json')),'stdout':ref(out/(mode+'.stdout')),'stderr':ref(out/(mode+'.stderr')),'full_report':{**ref(out/(mode+'.report.json.gz')),'uncompressed_sha256':sha_bytes(full_bytes)},'run':run,'exit':expected_exit,'actual_source_sha256':summary['actual_source_sha256'],'actual_maintained_helper_sha256':summary['actual_maintained_helper_sha256'],'target_fingerprint':summary['target_fingerprint'],'controls':summary['controls'],'s048_original_counts':child_counts,'parent_unchanged':True,'source_drift':[],'test_source_fingerprint':fingerprint,'persistent_readset_bindings':mappings})

comparison=load(out/'same-mutant-comparison.json')
assert comparison['runs'][0]['same_input_and_helper']==comparison['runs'][1]['same_input_and_helper']
assert reports[1]['actual_source_sha256']==reports[2]['actual_source_sha256']=='152324c9e622415ef43918ab2fcef66df3734cd3b1bc8c1d6b016e3857e456eb'
assert reports[1]['actual_maintained_helper_sha256']==reports[2]['actual_maintained_helper_sha256']==comparison['same_mutant_sha256']
assert sha(root/comparison['reviewer_helper'])==comparison['same_mutant_sha256']
assert (out/'healthy-tree'/folder/'check.mjs').read_bytes()==(out/'check-hooked.mjs').read_bytes()
assert (out/'weak-tree'/folder/'check.mjs').read_bytes()==(out/'check-hooked.mjs').read_bytes()
assert sha(out/'healthy-tree'/folder/'registry.mjs')==sha(out/'weak-tree'/folder/'registry.mjs')==sha(root/folder/'registry.mjs')
residual=sorted(str(p) for p in Path(tempfile.gettempdir()).resolve().glob('s049-source-binding-controls-*'))
assert not residual, residual
# 检查补丁的新增路由确实只有一个await入口。
code=(out/'check-hooked.mjs').read_text()
assert code.count('await runS048SourceBindingControls(root)')==1
assert code.count("trace.case_id === 'S049-REGRESSION-S048'\n    ? await runS048SourceBindingControls(root)")==1
registry=(out/'healthy-tree'/folder/'registry.mjs').read_text()
full= json.loads(gzip.decompress((out/'healthy-default.report.json.gz').read_bytes()))
assert full['selected']==1 and full['results'][0]['id']=='S049-REGRESSION-S048/default'

files=[ref(p) for p in sorted(out.iterdir()) if p.is_file() and p.name not in ['routing-witness.json']]
variant=[ref(p) for p in sorted((out/'variant-sources').iterdir()) if p.is_file()]
witness={'schema_version':'s050_source_binding_default_routing_witness_v1','generated_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'session_id':'DE-EXEC-S050','review_round':3,'maximum_review_rounds':3,'card':{'path':'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-routing-package-r001/card.json','canonical_json_sha256':'c7e5b70f8ddfec673006fafa9bf045468f807f5b2bfc426e275123fcc3486820'},'claim_ceiling':'同S050第3/3轮设计补充及自有候选树默认路由见证，非live修复、独立Validation或Goal完成','addendum':ref(session/'source-binding-routing-addendum-r001.md'),'default_route':{'case_id':'S049-REGRESSION-S048','trace_id':'S049-REGRESSION-S048/default','control_calls_in_branch':1,'controls_expected':23,'counting':'23控制独立计数；原290/733/57及39/184/9不变','maintained_helper_relative_path':str(folder/'s048-source-binding.mjs'),'temporary_refs_forbidden':True},'integration_witnesses':[{'id':'健康默认链执行全部控制','run':'healthy-default','result':'23/23，随后真实39/184/9保持，退出0'},{'id':'同一坏实现同一输入的路由前后对照','before':'weak-unhooked','after':'weak-hooked','same_mutant_sha256':comparison['same_mutant_sha256'],'same_input_sha256':comparison['same_input_sha256'],'result':'接线前真实链通过；接线后SB-004目标拒绝并退出2'}],'runs':reports,'same_mutant_comparison':ref(out/'same-mutant-comparison.json'),'cleanup':{'reported_temp_removed':True,'residual_control_directories':residual,'observed_at':datetime.datetime.now(datetime.timezone.utc).isoformat()},'protected_raw_refs':list(protected.values()),'protected_ref_count':len(protected),'candidate_22_preserved':len(before['candidate_22']),'own_output_files':files,'preserved_variant_sources':variant,'write_scope':['Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-routing-addendum-r001.md',str(out.relative_to(root))+'/'],'future_maintained_write_scope':trace['suggested_write_scope'],'not_executed':['完整733','完整57','正式Builder落地','独立最终Validation'],'next':'交当前第3/3轮独立Reviewer核验；本设计lane交付后停写'}
(out/'routing-witness.json').write_text(json.dumps(witness,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'result':'见证绑定与末检通过','protected_refs':len(protected),'runs':len(reports),'routing_witness':ref(out/'routing-witness.json'),'addendum':ref(session/'source-binding-routing-addendum-r001.md')},ensure_ascii=False))
