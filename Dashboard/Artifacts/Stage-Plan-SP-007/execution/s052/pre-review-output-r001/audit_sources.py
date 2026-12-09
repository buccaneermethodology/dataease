from pathlib import Path
import json,hashlib,re,difflib,collections
root=Path('/Users/xiaomei/Documents/projects/dataease');p=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052';out=p/'pre-review-output-r001'
inv=json.loads((p/'legacy-code-inventory-r001.json').read_text());disp=json.loads((p/'design-output-r001/source-disposition-r001.json').read_text());plans=json.loads((p/'design-output-r001/scenario-plans-r001.json').read_text())['plans'];cases=json.loads((p/'cases-r001.json').read_text())['cases'];rows=[]
sha=lambda b:hashlib.sha256(b).hexdigest()
for x in disp['files']:
 raw=(root/x['path']).read_bytes();lines=raw.decode().splitlines();refs=[]
 for q in x['references']:
  ls=(root/q['path']).read_text().splitlines();refs.append({'path':q['path'],'line':q['line'],'quoted_line_matches':ls[q['line']-1].startswith(q['quote'])})
 prev=x['previous_revision_ref'];diffok=None
 if x['exact_revision_diff_ref']:
  a=(root/prev).read_text().splitlines(True);b=raw.decode().splitlines(True)
  diff=''.join(difflib.unified_diff(a,b,fromfile=str(Path(prev).relative_to(Path(inv['source_root']))),tofile=x['relative_to_mvp']))
  diffok=diff==(p/'design-output-r001'/x['exact_revision_diff_ref']).read_text()
 cp=x['current_test_counterpart'];cpok=None
 if cp:cpok=(root/cp['path']).is_file() and sha((root/cp['path']).read_bytes())==cp['sha256'] and (((root/cp['path']).read_bytes()==raw)==cp['same_bytes'])
 rows.append({'inventory_id':x['inventory_id'],'path':x['path'],'sha256':sha(raw),'hash_matches':sha(raw)==x['sha256'],'extension':x['extension'],'disposition':x['disposition'],'scenario_id':x['scenario_id'],'family':x['family'],'revision_diff_matches':diffok,'reference_line_checks':refs,'current_counterpart_check':cpok,'counterpart':cp['path'] if cp else None,'global_dependencies_match':sorted(set(re.findall(r'globalThis\.([A-Za-z_$][\w$]*)',raw.decode())))==x['global_dependencies'],'review_status':'来源、修订、引用、处置已核；未执行产品场景'})
semantic=[]
for q in plans:
 path=root/q['source_ref']['path'];s=path.read_text();ls=s.splitlines();threshold=None
 if "phase = 'baseline'" in s and "phase = 'source_export'" in s:
  st=s.index("phase = 'baseline'");part=s[st:s.index("phase = 'source_export'",st)];vals=re.findall(r"matchingQuery\('([^']+)'\)",part)
  if len(vals)>=2:threshold={'actual_baseline':vals[0],'actual_copy_and_candidate':vals[1],'frozen_expected':q['expected'],'contradiction':q['expected'].get('baseline_threshold',vals[0])!=vals[0] or q['expected'].get('copied_threshold',vals[1])!=vals[1] or (q['scenario_id']=='OBS-MAP-REGION-PROBE' and vals!=['500','200'])}
 semantic.append({'scenario_id':q['scenario_id'],'source':q['source_ref'],'operation_source_lines_match':all(ls[x['line']-1]==x['source'] for x in q['exact_legacy_operations']),'axis_source_lines_match':all(ls[x['line']-1]==x['source'] for x in q['axis_type_configuration']),'has_positive_and_negative':all(q['scenario_id']+'/'+t in {c['case_id'] for c in cases} for t in ['positive','counterexample']),'threshold_comparison':threshold,'type_axis_lines':[{'line':i,'source':l} for i,l in enumerate(ls,1) if ('const axisConfiguration =' in l or 'q.type ===' in l or 'await dragField(' in l or 'await clearAxis(' in l)],'classification':'合同方向矛盾' if threshold and threshold['contradiction'] else '源操作/轴/预期已核；fixture具体化问题另见F03'})
actual=sorted(str(x.relative_to(root)) for x in (root/inv['source_root']).rglob('*') if x.is_file() and x.suffix in ['.js','.py','.mjs'])
summary={'schema_version':'s052_independent_source_audit_v1','inventory_count':len(rows),'actual_extension_tree_count':len(actual),'tree_exactly_matches':set(actual)=={x['path'] for x in rows},'unique_sha_count':len({x['sha256'] for x in rows}),'extensions':dict(collections.Counter(x['extension'] for x in rows)),'all_hashes_match':all(x['hash_matches'] for x in rows),'all_reference_lines_match':all(y['quoted_line_matches'] for x in rows for y in x['reference_line_checks']),'all_revision_diffs_match':all(x['revision_diff_matches'] is not False for x in rows),'all_counterparts_match':all(x['current_counterpart_check'] is not False for x in rows),'all_globals_match':all(x['global_dependencies_match'] for x in rows),'maintained_plans':len(semantic),'direction_contradictions':[x['scenario_id'] for x in semantic if x['threshold_comparison'] and x['threshold_comparison']['contradiction']],'archive_mjs_without_current_counterpart':[x['inventory_id'] for x in rows if x['extension']=='.mjs' and x['counterpart'] is None],'semantic_scope':'逐文件原字节/refs/diff/counterpart重算；56维护计划源操作、轴和方向核对；并未逐个执行真实产品场景','files':rows,'scenario_checks':semantic}
(out/'source-audit-r001.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in summary.items() if k not in ['files','scenario_checks']},ensure_ascii=False))
