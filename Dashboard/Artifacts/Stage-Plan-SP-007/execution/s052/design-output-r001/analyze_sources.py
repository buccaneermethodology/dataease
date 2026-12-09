"""只读原件，输出逐文件来源及 revision 差异；不执行历史工具。"""
from pathlib import Path
import collections, difflib, hashlib, json, re

REPO = Path(__file__).resolve().parents[6]
OUT = Path(__file__).resolve().parent
S052 = OUT.parent
inventory = json.loads((S052 / 'legacy-code-inventory-r001.json').read_text())
MVP = REPO / inventory['source_root']
files = inventory['files']
documents = []
for p in MVP.rglob('*'):
    if p.suffix in ('.md', '.json', '.py', '.js', '.mjs') and p.is_file():
        try:
            documents.append((p, p.read_text().splitlines()))
        except UnicodeError:
            pass
families = collections.defaultdict(list)
for f in files:
    key = re.sub(r'-r\d+(?=\.(js|py)$)', '', f['relative_to_mvp'])
    families[key].append(f)

special = {
    'capture-active-indicator.js': ('archive', '私有Vue owner、window WeakMap/节点身份的历史old-state取证快照；新driver只用正常UI/DOM，不将此私有内部捕获升级公共API；旧节点身份场景仍由S049/S053原义务保留。'),
    'observe-indicator-abort.js': ('archive', '直接读取wrapper/emitter及capture-active-indicator历史脚本，证明特定6761旧状态；现有S049真实renderer abort/rollback合同接续，旧浏览器实例身份不能在新合成fixture复活，保留原取证用途和真实浏览器缺口。'),
    'observe-logout-clear.js': ('archive', '跨页登录身份与已验证Vite模块实例投影，依赖特定登录现场；S049身份清理已有维护，S053只评估已有真实身份/数据库证据与缺口，不承担自动实施；真实权限实施原延期仍S041–S046，绝不以DEV桩替代。'),
    'observe-logout-reentry.js': ('archive', '必须承接原logout主page/context和已保存200，不能独立重跑为干净场景；保留历史恢复证据和DEV身份清理/重开原义务，S053仅评估已有证据/缺口；真实权限实施延期仍S041–S046。'),
    'probe-plugin-metadata.js': ('archive', '只读插件目录可见性探针，返回VISIBLE_METADATA_ONLY/UNKNOWN，本次CR21维护重点是复制观察可独立执行；目录可见性不是renderer支持或权限验收，无公共维护承诺。'),
    'recover-field-compatibility.js': ('archive', '历史失败后的退出/丢草稿恢复动作，独有恢复序列保留；新driver finally统一恢复/释放，不开放独立执行旧现场恢复脚本。'),
}

def disposition(f):
    rel = f['relative_to_mvp']; name = re.sub(r'-r\d+(?=\.(js|py)$)', '', Path(rel).name)
    if f['extension'] == '.js':
        if name in special:
            return special[name]
        return ('maintain', '通过显式fixture/上下文的公共观察driver承接；每家族独立scenario ID，revision差异原文另存，轴/数值/分页/故障策略不折叠。')
    if 'watch_runtime' in rel or 'watch-symbolic' in rel:
        return ('maintain', '新watch-runtime维护入口，保留生产命令限制与私密根；重开副本仅槽位差异，映射同一manager但保留运行ID。')
    if 'compare_png' in rel:
        return ('maintain', '新PNG compare/equality-gate入口，保留RGB/RGBA、8bit、filter0-4并明确尺寸/错误结果。')
    if 'check-ui-csv' in rel or 'check-map-stable' in rel:
        return ('maintain', '新evidence-check入口分别承接symbolic-csv与map-stable模式；保留CSV聚合/代表行/过滤树/保存重开语义。')
    if f['extension'] == '.py':
        reason = ('配置保护backup/check-before/capture-after/dry-run/restore及合成guard见证，已有显式GuardError/优化模式保护；涉及配置/DB，不执行、不迁移成新公共入口。' if 'basemap' in rel else '专用库准备/授权/授权只读回读的历史工具；涉及mysql/私密配置或DDL/GRANT，非本次维护执行授权；仅静态评估原保护，S053环境边界保留。')
        return ('archive', reason)
    return ('archive', '测试源码before/final/readiness/preimage快照：保留其特定修订的RED/审查/回滚来源，不直接改写为当前测试；当前core/tests/quality inventory/replay维护相应测试链，未宣称快照字节与当前相等。')

rows = []
bysha = collections.defaultdict(list)
for f in files:
    bysha[f['sha256']].append(f['path'])
for n, f in enumerate(files, 1):
    p = REPO / f['path']; raw = p.read_bytes(); s = raw.decode(); lines = s.splitlines()
    if hashlib.sha256(raw).hexdigest() != f['sha256']:
        raise RuntimeError('SOURCE_DRIFT:' + f['path'])
    rel = f['relative_to_mvp']; key = re.sub(r'-r\d+(?=\.(js|py)$)', '', rel)
    needles = [rel]
    if f['extension'] in ('.js', '.py'):
        needles.append(p.name)
    refs = []
    for q, qlines in documents:
        if q == p: continue
        for i, line in enumerate(qlines, 1):
            if any(x in line for x in needles):
                refs.append({'path': str(q.relative_to(REPO)), 'line': i, 'quote': line[:650]})
    kind, why = disposition(f)
    sid = 'OBS-' + re.sub(r'\.js$', '', Path(key).name).replace('observe-', '').upper() if f['extension'] == '.js' else ('WATCH-RUNTIME' if 'watch' in p.name else 'PNG-COMPARE' if 'compare_png' in p.name else 'CSV-SYMBOLIC' if 'check-ui-csv' in p.name else 'MAP-STABLE' if 'check-map' in p.name else None)
    features = []
    for i, line in enumerate(lines, 1):
        if re.search(r'axisConfiguration|const ids|schema_version|case_id|globalThis\.|assert |requireThat\(|raise |page\.(?:on|off|route|unroute)|write_text|writeFile|add_argument|return 0 if|child_reaped|same_dimensions|different_pixels', line):
            features.append({'line': i, 'quote': line})
    siblings = families[key]; latest = siblings[-1]
    previous = siblings[siblings.index(f)-1] if siblings.index(f) else None
    family_disposition = kind
    if f['extension']=='.js' and f != latest:
        kind = 'archive'
        why = '本revision独有改动保留为历史取证变体；逐字差异见exact_revision_diff_ref/后继diff，原输出槽位、执行失败或恢复现场不迁移成当前成功预期。家族最新维护/归档结论见family_disposition；不声称latest完全覆盖旧revision逻辑。' + why
    delta = ''.join(difflib.unified_diff((REPO / previous['path']).read_text().splitlines(True), s.splitlines(True), fromfile=previous['relative_to_mvp'], tofile=rel)) if previous else ''
    diffref = None
    if delta:
        diffref = f'revision-diffs/{n:03d}.diff'; target = OUT / diffref; target.parent.mkdir(exist_ok=True);target.write_text(delta)
    current = None
    marker = '/core/core-frontend/tests/'
    if marker in f['path']: current = 'core/core-frontend/tests/' + f['path'].split(marker)[-1]
    elif '/tests/' in rel and f['extension'] == '.mjs': current = 'core/core-frontend/tests/' + rel.split('/tests/',1)[1]
    currentref = None
    if current and (REPO / current).is_file():
        currentref = {'path': current, 'sha256': hashlib.sha256((REPO/current).read_bytes()).hexdigest(), 'same_bytes': (REPO/current).read_bytes() == raw}
    rows.append({**f, 'inventory_id': f'S052-SOURCE-{n:03d}', 'family': key, 'scenario_id': sid, 'family_disposition':family_disposition, 'disposition': kind, 'reason': why, 'content_features': features, 'global_dependencies': sorted(set(re.findall(r'globalThis\.([A-Za-z_$][\w$]*)',s))), 'references': refs, 'reference_search_scope': 'MVP目录内md/json/py/js/mjs文本，仅逐字路径/唯一工具basename；未命中保留空数组，不推断无外部消费者', 'duplicate_paths': bysha[f['sha256']], 'family_latest_ref': latest['path'], 'previous_revision_ref': previous['path'] if previous else None, 'exact_revision_diff_ref': diffref, 'current_test_counterpart': currentref})

summary = {'schema_version': 's052_source_disposition_v1', 'source_inventory_sha256': hashlib.sha256((S052/'legacy-code-inventory-r001.json').read_bytes()).hexdigest(), 'counts': inventory['counts'], 'disposition_file_counts': dict(collections.Counter(x['disposition'] for x in rows)), 'js_family_count': len({x['family'] for x in rows if x['extension']=='.js'}), 'js_maintained_family_count': len({x['family'] for x in rows if x['extension']=='.js' and x['disposition']=='maintain'}), 'files': rows}
(OUT/'source-disposition-r001.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
overview=[]
for key,fs in families.items():
    if fs[0]['extension']!='.js':continue
    r=next(x for x in rows if x['path']==fs[-1]['path']); feats=r['content_features']
    overview.append({'family':key,'revision_count':len(fs),'disposition':r['disposition'],'scenario_id':r['scenario_id'],'reason':r['reason'],'axes_and_identity':[x for x in feats if 'axisConfiguration' in x['quote'] or 'const ids' in x['quote']], 'assertion_fingerprints':sorted(set(re.findall(r"(?:requireThat|need)\([^\n]*?,\s*'([^']+)'",(REPO/r['path']).read_text()))),'latest_ref':r['path']})
(OUT/'scenario-map-r001.json').write_text(json.dumps(overview,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items() if k!='files'},ensure_ascii=False))
