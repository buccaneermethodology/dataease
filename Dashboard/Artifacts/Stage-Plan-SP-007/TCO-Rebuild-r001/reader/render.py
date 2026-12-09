#!/usr/bin/env python3
"""从唯一 TCO 阅读底表生成中文离线 Markdown、HTML 和精确来源页。"""
import argparse
import hashlib
import json
import re
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def load(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def esc(value):
    return escape(str(value), quote=True)


def anchor(prefix, key):
    value = str(key)
    clean = re.sub(r'[^A-Za-z0-9_-]', '-', value)
    return prefix + clean + (('-' + sha(value.encode())[:8]) if clean != value else '')


def href(file, target):
    return quote(file, safe='/') + '#' + quote(target, safe='')


def script_json(value):
    return json.dumps(value, ensure_ascii=True, separators=(',', ':')).replace('<', r'\u003c')


def plain_list(items):
    return '<ul>' + ''.join('<li>' + esc(x) + '</li>' for x in items) + '</ul>'


def lines_svg(value, width=22):
    return [str(value)[n:n+width] for n in range(0, len(str(value)), width)] or ['']



STATE_EXPLANATIONS = {
    'coverage_state': {
        'test_bound': '已有与本能力相关的历史测试证据，可说明相应测试及其明确边界内的行为，不能据此认定完整产品场景已经通过。',
        'design_only': '目前只有合同或设计层依据，尚不能说明对应产品行为已经运行通过。',
    },
    'lifecycle': {
        'implemented': '已有历史实现记录；本轮没有重新执行产品。',
        'contract_defined': '能力合同已经定义，仍需补齐对应实现及运行证据。',
    },
    'validation_posture': {
        'independently_validated': '对应历史证据曾经独立审查，结论仍受原审查范围限制；本轮没有新增运行见证。',
        'producer_checked': '目前有作者侧检查，尚不能等同独立审查通过。',
        'not_validated': '尚无对应运行验收通过的证据，需要继续验证。',
    },
}


def evidence_explanation(snapshot):
    values = []
    for field in ('coverage_state', 'lifecycle', 'validation_posture'):
        value = snapshot[field]
        if value not in STATE_EXPLANATIONS[field]:
            raise ValueError('未知状态，不擅自翻译：' + field + '=' + str(value))
        values.append(STATE_EXPLANATIONS[field][value])
    return ' '.join(values)


def flow_svg(module, placement):
    steps = module['steps']
    skip = [(n, target, condition) for n, step in enumerate(steps, 1) for target, condition in step[2] if target != n + 1]
    lanes = {(n, target): 510 + index * 180 for index, (n, target, _) in enumerate(skip)}
    width, height = max(680, 710 + 180 * len(skip)), len(steps) * 180 + 25
    marker = placement + '-arrow'
    edge_desc, edges, boxes = [], [], []
    for n, step in enumerate(steps, 1):
        title, _, outgoing = step
        top = (n-1) * 180 + 22
        boxes.append(f'<g data-step="{n}"><rect x="28" y="{top}" width="400" height="72" rx="9"/><text x="228" y="{top+29}" text-anchor="middle">')
        for i, line in enumerate(lines_svg(f'{n}. {title}', 24)):
            boxes.append(f'<tspan x="228" dy="{0 if i == 0 else 22}">{esc(line)}</tspan>')
        boxes.append('</text></g>')
        for target, condition in outgoing:
            edge_desc.append(f'{n} → {target}：{condition}')
            end = (target-1)*180 + 22
            if target == n + 1:
                route = f'M 228 {top+72} V {end-4}'
                x, y = 242, top + 95
            else:
                lane = lanes[n, target]
                route = f'M 428 {top+36} H {lane} V {end+36} H 432'
                x, y = lane+8, (top+end)/2 + 30
            edges.append(f'<g data-edge="{n}-{target}"><path d="{route}" marker-end="url(#{marker})"/><text x="{x}" y="{y}">')
            for i, line in enumerate(lines_svg(condition, 13)):
                edges.append(f'<tspan x="{x}" dy="{0 if i == 0 else 18}">{esc(line)}</tspan>')
            edges.append('</text></g>')
    return f'<div class="diagram"><svg id="{placement}-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{esc(module["id"])}流程图（推断）" viewBox="0 0 {width} {height}" width="{width}" height="{height}"><title>{esc(module["id"])} · {esc(module["title"])}流程（推断）</title><desc>{esc("；".join(edge_desc))}</desc><defs><marker id="{marker}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" class="arrow"/></marker></defs>{"".join(edges)}{"".join(boxes)}</svg></div>'


CSS = '''
:root{--ink:#18332b;--muted:#536b61;--line:#cfded5;--paper:#f3f7f3;--accent:#236453}*{box-sizing:border-box}[hidden]{display:none!important}html{scroll-padding-top:180px}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.7 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;overflow-wrap:anywhere}a{color:#17614e;text-underline-offset:.2em}:focus-visible{outline:3px solid #b56f00;outline-offset:3px}.shell{max-width:1180px;margin:auto;padding:22px}header{background:#18372f;color:#f4fff7}header a{color:#d3f8e9}h1{font-size:clamp(27px,4vw,43px);line-height:1.25;margin:8px 0 18px}h2{font-size:22px}h3{font-size:18px}p{margin:8px 0 14px}.muted{color:var(--muted)}.warning{background:#fff3d9;border-left:4px solid #ba7a15;padding:12px 18px}.toolbar{position:sticky;top:0;background:#f3f7f3f7;border-bottom:1px solid var(--line);z-index:2}.tools{display:flex;flex-wrap:wrap;gap:10px;align-items:end}label{display:grid;gap:3px;font-size:14px}input,select,button{font:inherit;padding:7px 10px;border:1px solid #aebfb4;border-radius:5px;background:white;color:var(--ink)}button{cursor:pointer}input{width:240px}.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}details{border:1px solid var(--line);border-radius:8px;background:#fff;margin:13px 0}summary{padding:12px 16px;cursor:pointer;font-weight:650}details[open]>summary{border-bottom:1px solid var(--line);background:#eaf3ec}.body{padding:10px 20px 18px}.body details{border-left:3px solid #9dbba9}.tag{display:inline-block;font-size:12px;padding:1px 7px;border-radius:5px;background:#fff0ce;color:#795500;font-weight:500;margin-left:8px}.definition{font-size:14px;color:var(--muted)}.diagram{overflow:auto;border:1px solid var(--line);border-radius:7px;background:#fafdfb;margin:10px 0 18px}.diagram svg{max-width:none;display:block}.diagram rect{fill:#e9f4ec;stroke:#7ca18c;stroke-width:1.4}.diagram text{font-size:15px;fill:#1b3d2f}.diagram path{fill:none;stroke:#6a8c7b;stroke-width:1.5}.diagram .arrow{fill:#6a8c7b;stroke:none}.steps li{padding:4px 0 10px}.steps .route{color:#506c5d;font-size:14px}.source-line{display:block;white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.7 ui-monospace,monospace}.source-line:target,article:target,details:target{background:#fff0c8;outline:2px solid #bd8424}.line-no{display:inline-block;min-width:5em;color:#6a7e71;user-select:none}pre{white-space:pre-wrap;overflow-wrap:anywhere}.source-body{max-height:75vh;overflow:auto}.jump{display:flex;gap:8px 18px;flex-wrap:wrap}.status{font-size:14px}.evidence-table{overflow:auto}.evidence-table table{border-collapse:collapse;width:100%;min-width:680px}.evidence-table th,.evidence-table td{padding:12px;border:1px solid var(--line);text-align:left;vertical-align:top}.evidence-table th{background:#eaf3ec}.evidence-table td:first-child{min-width:110px;font-weight:650}.evidence-table td:nth-child(2){width:45%}footer{padding:25px 0;font-size:14px;color:var(--muted)}@media(max-width:600px){.shell{padding:13px}.body{padding:8px 12px}input{width:100%}.toolbar{position:relative}html{scroll-padding-top:12px}}
'''


JS = r'''
(() => {
  const form = document.querySelector('#filters');
  const profiles = [...document.querySelectorAll('[data-profile]')];
  const modules = [...document.querySelectorAll('[data-module]')];
  const normalize = value => value.normalize('NFKC').toLowerCase().trim();
  // M/TP 编号按完整 token 比较；正文查询只使用 M 自身，不叠加祖先全文。
  function queryMatch(text, query, moduleId, profileId) {
    const body = normalize(text);
    return normalize(query).split(/\s+/).filter(Boolean).every(token => {
      if (/^m\d+$/i.test(token)) return normalize(moduleId) === token;
      if (token === normalize(profileId)) return true;
      if (/^tp[-_]?[a-z0-9-]+$/i.test(token)) return normalize(profileId) === token;
      return body.includes(token);
    });
  }
  function applyFilters(openMatches = true) {
    const p = form.elements.profile.value, m = form.elements.module.value;
    const query = form.elements.query.value;
    let count = 0, visibleProfiles = 0;
    for (const profile of profiles) {
      let visible = false;
      for (const module of modules.filter(node => node.closest('[data-profile]') === profile)) {
        const match = (!p || profile.dataset.profile === p) && (!m || module.dataset.module === m) && queryMatch(module.dataset.search, query, module.dataset.module, profile.dataset.profile);
        module.hidden = !match;
        if (match) { visible = true; count++; if (openMatches && (p || m || query)) module.open = true; }
      }
      profile.hidden = !visible;
      if (visible) { visibleProfiles++; if (openMatches && (p || m || query)) profile.open = true; }
    }
    document.querySelector('#result').textContent = `显示 ${visibleProfiles} 个 TP、${count} 处 M；共享 M 的定义仍为单例。`;
  }
  function visibleDetails() { return [...document.querySelectorAll('details[data-expand]')].filter(node => !node.closest('[hidden]')); }
  function reveal(hash) {
    if (!hash || hash.length <= 1) return;
    let id; try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const node = document.getElementById(id); if (!node) return;
    if (node.closest('[hidden]')) { form.reset(); applyFilters(false); }
    for (let target = node; target; target = target.parentElement) if (target.tagName === 'DETAILS') target.open = true;
    requestAnimationFrame(() => node.scrollIntoView({block:'start'}));
  }
  form.addEventListener('input', () => applyFilters());
  form.addEventListener('submit', event => event.preventDefault());
  document.querySelector('#expand').addEventListener('click', () => visibleDetails().forEach(node => {node.open = true;}));
  document.querySelector('#level').addEventListener('click', () => {
    const closed = visibleDetails().filter(node => !node.open && ![...ancestors(node)].some(parent => parent.tagName === 'DETAILS' && !parent.open));
    closed.forEach(node => {node.open = true;});
  });
  function* ancestors(node) { for(let parent = node.parentElement; parent; parent = parent.parentElement) yield parent; }
  document.querySelector('#collapse').addEventListener('click', () => visibleDetails().forEach(node => {node.open = false;}));
  document.querySelector('#clear').addEventListener('click', () => { form.reset(); applyFilters(false); });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) reveal(link.getAttribute('href'));
  });
  window.addEventListener('hashchange', () => reveal(location.hash));
  applyFilters(false); reveal(location.hash);
})();
'''

SOURCE_JS = r'''
(() => {
  const documents = JSON.parse(document.querySelector('#documents').textContent);
  document.querySelectorAll('[data-download]').forEach(button => button.addEventListener('click', () => {
    const doc = documents[button.dataset.download];
    const blob = new Blob(['\ufeff', doc.content], {type:doc.mime + ';charset=utf-8'});
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = doc.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }));
  function reveal(fragment = location.hash) {
    let id; try { id = decodeURIComponent(fragment.slice(1)); } catch { return; }
    const node = document.getElementById(id); if (!node) return;
    for(let parent = node; parent; parent = parent.parentElement) if(parent.tagName === 'DETAILS') parent.open = true;
    requestAnimationFrame(() => node.scrollIntoView({block:'start'}));
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) reveal(link.getAttribute('href'));
  });
  window.addEventListener('hashchange', () => reveal()); reveal();
})();
'''


def page(title, body, script=''):
    return '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title><style>' + CSS + '</style></head><body>' + body + ('<script>' + script + '</script>' if script else '') + '</body></html>\n'


class LinkInventory(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids = []; self.links = []; self.external = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs: self.ids.append(attrs['id'])
        if tag == 'a' and 'href' in attrs: self.links.append(attrs['href'])
        if tag in ('script', 'link', 'img'):
            for name in ('src', 'href'):
                if name in attrs: self.external.append(attrs[name])


def validate_pages(pages):
    inventories = {}
    for name, content in pages.items():
        inv = LinkInventory(); inv.feed(content)
        if len(inv.ids) != len(set(inv.ids)): raise ValueError('重复 HTML id：' + name)
        if inv.external: raise ValueError('不允许外部资源：' + repr(inv.external))
        inventories[name] = inv
    count = 0
    for name, inv in inventories.items():
        for link in inv.links:
            parsed = urlsplit(link)
            target = unquote(parsed.path) or name
            if parsed.scheme or parsed.netloc or target not in inventories: raise ValueError('未知链接：' + link)
            if parsed.fragment and unquote(parsed.fragment) not in inventories[target].ids: raise ValueError('未知锚点：' + link)
            count += 1
    return count


def render(data_path, workspace, output_dir):
    data_raw = data_path.read_bytes(); data = json.loads(data_raw)
    if data['schema'] != 'quality_tco_reader.v1': raise ValueError('未知阅读底表接口')
    resolve = lambda value: (workspace / value).resolve()
    kym_path = resolve(data['kym_path']); kym_raw = kym_path.read_bytes(); kym = json.loads(kym_raw)
    if sha(kym_raw) != data['kym_ref']['sha256'].removeprefix('sha256:'): raise ValueError('KYM摘要漂移')
    if data['statements'] != kym['statements']: raise ValueError('底表陈述不是当前KYM完整陈述')
    catalog_path = resolve(data['source_catalog']); catalog = load(catalog_path)
    records = {s['id']: s for s in data['statements']}
    if len(records) != len(data['statements']): raise ValueError('statement ID重复')
    definitions = data['modules']
    modules = list(definitions.values()) if isinstance(definitions, dict) else definitions
    by_m = {m['id'].upper(): m for m in modules}
    if len(by_m) != len(modules): raise ValueError('M身份重复')
    if set(by_m) != {'M'+str(n) for n in range(1,27)}: raise ValueError('必须保留26M单例')
    profiles = data['profiles']
    if len(profiles) != 7 or len({p['id'] for p in profiles}) != 7: raise ValueError('必须保留7个唯一TP')
    source_hashes, docs, sources = {}, {}, []
    source_lines = {}
    for source_id, item in catalog['by_source_id'].items():
        manifest = load(resolve(item['manifest_path'])); raw = resolve(item['snapshot_path']).read_bytes(); actual = sha(raw)
        if manifest['source_id'] != source_id or item.get('source_id', source_id) != source_id: raise ValueError('来源身份漂移：'+source_id)
        if actual != item['snapshot_sha256'].removeprefix('sha256:') or manifest['digest'] != 'sha256:'+actual: raise ValueError('来源摘要漂移：'+source_id)
        content = raw.decode('utf-8-sig'); lines = content.splitlines(); source_lines[source_id] = lines; source_hashes[source_id] = actual
        docs[source_id] = {'name': Path(item['snapshot_path']).name, 'mime':'text/plain', 'content':content}
        title = manifest['original_name'] + ' · ' + source_id
        line_html = ''.join(f'<span class="source-line" id="{anchor("source-",source_id)}-L{n}"><span class="line-no">{n:04d}</span>{esc(line)}</span>' for n,line in enumerate(lines,1))
        sources.append(f'<details data-expand id="{anchor("source-",source_id)}"><summary>{esc(title)}</summary><div class="body"><p>原始路径：{esc(item["original_path"])}</p><p>冻结来源 SHA-256：{actual}</p><button data-download="{esc(source_id)}">下载 UTF-8 原文</button><div class="source-body">{line_html}</div></div></details>')
    reference_count = 0
    statement_html = []
    for key, s in records.items():
        links = []
        for ref in s.get('source_refs', []):
            source_id = ref['source_id']; first, last = ref['start_line'], ref['end_line']
            if source_id not in source_lines or not 1 <= first <= last <= len(source_lines[source_id]): raise ValueError('来源引用或行号无效：'+key)
            target = anchor('source-',source_id)+'-L'+str(first)
            links.append(f'<li><a href="#{quote(target,safe="")}">{esc(source_id)} · 原文第{first}–{last}行</a> · {esc(ref.get("note",""))}</li>'); reference_count += 1
        support = s.get('support_status','unknown'); label = '推断' if support=='inferred' else ('待确认' if support in ('unknown','unresolved','disputed') else support)
        statement_html.append(f'<article id="{anchor("statement-",key)}"><h3>{esc(key)} <span class="tag">{esc(label)}</span></h3><p>{esc(s["text"])}</p><ul>{"".join(links)}</ul></article>')
    for key, value in [('kym-json',kym_path), ('reader-data',data_path), ('model-json',resolve(data['model_path'])), ('coverage-json',resolve(data['coverage_path']))]:
        raw = value.read_bytes(); docs[key] = {'name':value.name,'mime':'application/json','content':raw.decode('utf-8-sig')}
    source_statement_link = lambda key: href('sources.html', anchor('statement-',key))
    def refs(keys):
        result=[]
        for key in keys:
            if key not in records: raise ValueError('未知statement：'+key)
            result.append(f'<a href="{source_statement_link(key)}">{esc(key)}</a>')
        return ' · '.join(result)
    def record_cards(keys):
        refs(keys)
        return '<ul>' + ''.join(f'<li><p>{esc(records[key]["text"])}</p><a href="{source_statement_link(key)}">精确依据 · {esc(key)}</a></li>' for key in keys) + '</ul>'
    module_order = sorted(modules, key=lambda m:int(m['id'][1:])); placements=[]; md=[]; placement_count=0; edge_count=0
    md.extend([f'# {data["title"]}', '', data['boundary'], '', '**本稿是人工阅读候选。所有业务流程展开标为推断；产品执行、Coverage批准和真实浏览器观察均不能由本稿推导。**', '', f'KYM {data["kym_ref"]["revision"]} · SHA-256 `{sha(kym_raw)}`', ''])
    snapshots = data['status_snapshot']
    if set(snapshots) != set(by_m): raise ValueError('证据状态须完整对应26M')
    for snapshot in snapshots.values():
        evidence_explanation(snapshot)
        if not str(snapshot['remaining_work']).strip(): raise ValueError('缺少本M具体剩余工作')
    for p in profiles:
        pid = p['id']; panchor=anchor('profile-',pid); module_parts=[]
        mids = [str(x).upper() for x in p['m_ids']]
        if len(mids)!=len(set(mids)) or any(x not in by_m for x in mids): raise ValueError('TP包含重复或未知M：'+pid)
        md.extend([f'<a id="{panchor}"></a>',f'## {pid} · {p["label"]}', '', str(p['objective']), '', str(p['description']), '', '关联要求：',*['- '+records[key]['text']+f' [精确依据]({source_statement_link(key)})' for key in p['requirement_refs']], '', '关联M：'+'、'.join(mids), ''])
        for mid in mids:
            m=by_m[mid]; placement=panchor+'-'+mid.lower(); placement_count+=1
            if m['support_status']!='inferred': raise ValueError('流程展开必须显式推断：'+mid)
            for n, step in enumerate(m['steps'],1):
                if len(step)!=3: raise ValueError('步骤接口错误：'+mid)
                targets=[]
                for target, condition in step[2]:
                    if type(target) is not int or not n<target<=len(m['steps']) or not str(condition).strip(): raise ValueError('流程转移错误：'+mid)
                    targets.append(target); edge_count+=1
                if len(targets)!=len(set(targets)): raise ValueError('重复边：'+mid)
            process=[]
            for n,(title,detail,outgoing) in enumerate(m['steps'],1):
                route='；'.join(f'→ 第{target}步：{condition}' for target,condition in outgoing) or '此分支结束。'
                process.append(f'<li id="{placement}-step-{n}"><strong>{n}. {esc(title)}</strong><p>{esc(detail)}</p><p class="route">{esc(route)}</p></li>')
            body = f'<p class="definition">共享定义：{esc(mid)} / {esc(m["node_id"])}；当前是在 {esc(pid)} 下的引用。业务执行方：{esc(m["owner"])}；操作类型：{esc(m["operation"])}（建模推断）。</p>'
            body += f'<details data-expand id="{placement}-topic"><summary>Topic · 做什么</summary><div class="body"><p>{esc(m["topic"])}</p></div></details>'
            scope=f'<h3>经手范围</h3>{plain_list(m["included"])}<h3>边界与交接</h3>{plain_list(m["excluded"])}'
            scope+=f'<details data-expand id="{placement}-flow"><summary>业务流程图（推断）</summary><div class="body">{flow_svg(m,placement)}</div></details>'
            scope+=f'<details data-expand id="{placement}-ipo"><summary>IPO · Input / Process / Output（推断）</summary><div class="body"><h3>Input · 输入</h3>{plain_list(m["input"])}<h3>Process · 逐步处理</h3><ol class="steps">{"".join(process)}</ol><h3>Output · 输出</h3>{plain_list(m["output"])}</div></details>'
            scope+=f'<details data-expand id="{placement}-example"><summary>完整例子（仅为举例，非运行证据）</summary><div class="body"><p>{esc(m["example"])}</p></div></details>'
            body+=f'<details data-expand id="{placement}-scope"><summary>Scope · 怎样做、做到哪里</summary><div class="body">{scope}</div></details>'
            body+=f'<details data-expand id="{placement}-purpose"><summary>Purpose · 为什么重要</summary><div class="body"><p>{esc(m["purpose"])}</p></div></details><p>精确KYM依据：{refs(m["source_statement_refs"])}</p>'
            evidence_text=evidence_explanation(snapshots[mid])
            remaining_work=snapshots[mid]['remaining_work']
            body+=f'<details data-expand class="module-evidence" data-evidence-module="{esc(mid)}" id="{placement}-evidence"><summary>当前证据与剩余工作（独立于TSP）</summary><div class="body"><h3>已有证据能说明什么</h3><p>{esc(evidence_text)}</p><h3>还需补什么</h3><p class="remaining-work">{esc(remaining_work)}</p></div></details>'
            search=' '.join([mid,m['title'],m['topic'],m['purpose'],*m['included'],*m['excluded'],*m['input'],*m['output'],m['example'],*[' '.join([step[0],step[1],*[e[1] for e in step[2]]]) for step in m['steps']]])
            module_parts.append(f'<details data-expand data-module="{esc(mid)}" data-search="{esc(search)}" id="{placement}"><summary>{esc(mid)} · {esc(m["title"])} <span class="tag">推断</span></summary><div class="body">{body}</div></details>')
            md.extend([f'<a id="{placement}"></a>',f'### {mid} · {m["title"]}（推断）','',f'共享定义：{mid} / {m["node_id"]}。执行方：{m["owner"]}；操作类型：{m["operation"]}。','', '#### Topic', '',m['topic'],'','#### Scope','','经手范围：',*['- '+x for x in m['included']],'','边界与交接：',*['- '+x for x in m['excluded']],'','业务流程图（推断）：','','```mermaid','flowchart TD'])
            for n,step in enumerate(m['steps'],1):
                md.append(f'  S{n}["{n}. {step[0].replace(chr(34),chr(39))}"]')
            for n,step in enumerate(m['steps'],1):
                for target,condition in step[2]: md.append(f'  S{n} -->|"{condition.replace(chr(34),chr(39))}"| S{target}')
            md.extend(['```','','Input：',*['- '+x for x in m['input']],'','Process：'])
            for n,step in enumerate(m['steps'],1):
                md.extend([f'{n}. **{step[0]}**：{step[1]}','   '+'；'.join(f'→ 第{target}步：{condition}' for target,condition in step[2]) if step[2] else '   此分支结束。'])
            md.extend(['','Output：',*['- '+x for x in m['output']],'','例子（仅为举例，非运行证据）：',m['example'],'','#### Purpose','',m['purpose'],'','KYM依据：'+' · '.join(f'[{key}]({source_statement_link(key)})' for key in m['source_statement_refs']),'','#### 当前证据与剩余工作（独立于TSP）','',evidence_text,'','还需补什么：'+remaining_work,''])
        q=p['question_refs']
        question_html=f'<h3>只与本TP明确关联的问题（待确认）</h3>{record_cards(q)}' if q else '<p class="muted">本TP未定点关联问题；全局待确认项统一留在全局问题区。</p>'
        md.extend(['关联问题：'+(' · '.join(f'[{key}]({source_statement_link(key)})' for key in q) if q else '未定点关联；查看全局问题。'),''])
        placements.append(f'<details data-expand data-profile="{esc(pid)}" id="{panchor}"><summary>{esc(pid)} · {esc(p["label"])}</summary><div class="body"><p><strong>目标：</strong>{esc(p["objective"])}</p><p>{esc(p["description"])}</p><h3>源要求</h3>{record_cards(p["requirement_refs"])}<p>关联M：{esc("、".join(mids))}</p>{question_html}{"".join(module_parts)}</div></details>')
    question_keys=data.get('global_question_refs', [s['id'] for s in records.values() if s.get('statement_type')=='question' and not any(s['id'] in p['question_refs'] for p in profiles)])
    evidence_rows=''.join(f'<tr data-evidence-row="{esc(m["id"])}"><td>{esc(m["id"])} · {esc(m["title"])}</td><td>{esc(evidence_explanation(snapshots[m["id"]]))}</td><td class="remaining-work">{esc(snapshots[m["id"]]["remaining_work"])}</td></tr>' for m in module_order)
    evidence_table='<div class="evidence-table"><table><thead><tr><th>M</th><th>已有证据能说明什么</th><th>还需补什么</th></tr></thead><tbody>'+evidence_rows+'</tbody></table></div>'
    options_p=''.join(f'<option value="{esc(p["id"])}">{esc(p["id"])} · {esc(p["label"])}</option>' for p in profiles)
    options_m=''.join(f'<option value="{esc(m["id"])}">{esc(m["id"])} · {esc(m["title"])}</option>' for m in module_order)
    jump=''.join(f'<a href="#{anchor("profile-",p["id"])}">{esc(p["id"])}</a>' for p in profiles)
    header=f'<header><div class="shell"><h1>{esc(data["title"])}</h1><p>{esc(data["boundary"])}</p><p>26个M定义单例 · 7个TP引用 · 六切片与长期愿景分列</p><p>KYM {esc(data["kym_ref"]["revision"])} · SHA-256 {sha(kym_raw)}</p><a href="sources.html">KYM陈述、精确来源与UTF-8下载</a></div></header>'
    toolbar=f'<div class="toolbar"><div class="shell"><form id="filters" class="tools"><label>目标TP<select name="profile"><option value="">全部TP</option>{options_p}</select></label><label>精确能力M<select name="module"><option value="">全部M</option>{options_m}</select></label><label>关键词（空格表示同时匹配）<input name="query" type="search" placeholder="如 M1 或 保存"></label></form><div class="actions"><button id="expand">展开当前筛选结果</button><button id="level">展开一层</button><button id="collapse">收起当前结果</button><button id="clear">清除筛选</button></div><p id="result" class="status" aria-live="polite"></p></div></div>'
    body=header+toolbar+f'<main class="shell"><p class="warning">候选建模：流程、责任方及具体步骤均为推断。此页不代表产品已实现、Coverage已批准或真实浏览器验收通过。长期总览是非执行性愿景，不进入六切片达成分母。</p><nav class="jump">{jump}<a href="#global-questions">全局问题</a><a href="#status-snapshot">证据与待确认</a></nav>{"".join(placements)}<details data-expand id="global-questions"><summary>全局待确认问题 · 不群发给每个TP</summary><div class="body">{record_cards(question_keys)}</div></details><details data-expand id="status-snapshot"><summary>本轮证据状态与限制（独立于TSP）</summary><div class="body">{evidence_table}<p>实际浏览器打开、中文显示及交互观察：not_observed（未观察）。静态检查不替代实际浏览器签收。</p></div></details></main>'
    main_page=page(data['title'],body,JS)
    downloads=''.join(f'<button data-download="{key}">{label}（UTF-8）</button>' for key,label in [('tco-markdown','下载TCO Markdown'),('reader-data','下载阅读底表'),('kym-json','下载KYM'),('model-json','下载模型'),('coverage-json','下载Coverage')])
    md.extend(['## 全局待确认问题','','\n'.join(f'- {records[key]["text"]} [精确依据]({source_statement_link(key)})' for key in question_keys),'','## 证据与限制（独立于TSP）','','| M | 已有证据能说明什么 | 还需补什么 |','| --- | --- | --- |',*[f'| {m["id"]} · {m["title"]} | {evidence_explanation(snapshots[m["id"]])} | '+str(snapshots[m["id"]]["remaining_work"]).replace('|',r'\|')+' |' for m in module_order],'','真实浏览器打开、中文显示与交互：not_observed（未观察）。静态检查不替代实际浏览器签收。',''])
    markdown='\n'.join(md);docs['tco-markdown']={'name':'tco.md','mime':'text/markdown','content':markdown}
    source_body='<header><div class="shell"><h1>精确来源阅读器</h1><p>陈述ID → source_id → 冻结原文行。相同文件名不会合并来源身份。</p><a href="tco.html">返回TCO</a></div></header><main class="shell"><div class="actions">'+downloads+'</div><p class="warning">原文在本页内嵌，下载显式使用UTF-8 BOM与charset；推断、待确认和历史状态保持来源边界。</p><h2>KYM完整陈述</h2>'+''.join(statement_html)+'<h2>冻结来源原文</h2>'+''.join(sources)+'</main><script type="application/json" id="documents">'+script_json(docs)+'</script>'
    source_page=page('精确来源 · TCO候选',source_body,SOURCE_JS)
    pages={'tco.html':main_page,'sources.html':source_page}; link_count=validate_pages(pages)
    output_dir.mkdir(parents=True,exist_ok=True)
    for name,content in pages.items(): (output_dir/name).write_text(content,encoding='utf-8-sig')
    (output_dir/'tco.md').write_text(markdown,encoding='utf-8')
    for name,content in pages.items():
        written=(output_dir/name).read_bytes()
        if not written.startswith(b'\xef\xbb\xbf') or written.decode('utf-8-sig') != content or '<meta charset="utf-8">' not in content: raise ValueError('HTML UTF-8/BOM回读失败：'+name)
    if href('来源 阅读.html','中文 锚点') != '%E6%9D%A5%E6%BA%90%20%E9%98%85%E8%AF%BB.html#%E4%B8%AD%E6%96%87%20%E9%94%9A%E7%82%B9': raise ValueError('中文空格URI编码失败')
    outputs={name:sha((output_dir/name).read_bytes()) for name in ['tco.md','tco.html','sources.html']}
    report={'schema':'quality_tco_reader_render_report.v1','input_sha256':sha(data_raw),'input_files':{str(path.relative_to(workspace)):sha(path.read_bytes()) for path in [data_path,kym_path,catalog_path,resolve(data['model_path']),resolve(data['coverage_path'])]},'kym_sha256':sha(kym_raw),'catalog_sha256':sha(catalog_path.read_bytes()),'renderer_sha256':sha(Path(__file__).read_bytes()),'output_sha256':outputs,'source_sha256_by_id':source_hashes,'counts':{'profiles':len(profiles),'module_definitions':len(by_m),'placements':placement_count,'edges_in_placements':edge_count,'statements':len(records),'sources':len(source_hashes),'source_refs':reference_count,'hrefs':link_count},'checks':{key:'pass' for key in ['input_kym_binding','complete_kym_statements','source_id_binding','source_snapshot_digest','source_ref_line_range','unique_html_ids','all_href_fragments_exist','offline_no_external_resources','html_utf8_bom','chinese_space_uri_function','shared_steps_svg_process','exact_module_dataset']},'browser_validation':'not_observed_host_file_policy_denial_no_bypass','claim_ceiling':'人工阅读候选生成与静态检查；不是浏览器或产品验收'}
    (output_dir/'render-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return report


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data',required=True,type=Path);parser.add_argument('--workspace',required=True,type=Path);parser.add_argument('--output-dir',required=True,type=Path)
    args=parser.parse_args();report=render(args.data.resolve(),args.workspace.resolve(),args.output_dir.resolve())
    print(json.dumps({'counts':report['counts'],'browser_validation':report['browser_validation']},ensure_ascii=False))


if __name__=='__main__': main()
