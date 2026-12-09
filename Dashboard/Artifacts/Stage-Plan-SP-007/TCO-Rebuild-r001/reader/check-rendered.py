#!/usr/bin/env python3
"""作者侧实际文件检查；不替代独立审查或实际浏览器观察。"""
import hashlib
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[4]


class Node:
    def __init__(self, tag, attrs=(), parent=None):
        self.tag, self.attrs, self.parent = tag, dict(attrs), parent
        self.content = []
    def text(self):
        return ''.join(x.text() if isinstance(x, Node) else x for x in self.content)
    def all(self, tag=None):
        for item in self.content:
            if isinstance(item, Node):
                if tag is None or item.tag == tag:
                    yield item
                yield from item.all(tag)


class Document(HTMLParser):
    def __init__(self, content):
        super().__init__(); self.root = Node('document'); self.stack = [self.root]
        self.feed(content)
    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs, self.stack[-1]); self.stack[-1].content.append(node)
        if tag not in ('meta', 'input', 'link', 'img', 'br', 'hr'): self.stack.append(node)
    def handle_endtag(self, tag):
        for pos in range(len(self.stack)-1, 0, -1):
            if self.stack[pos].tag == tag:
                self.stack = self.stack[:pos]; break
    def handle_data(self, value): self.stack[-1].content.append(value)


def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    data_path = HERE.parent / 'reader-data.json'
    data = json.loads(data_path.read_text())
    report = json.loads((HERE/'render-report.json').read_text())
    modules = {m['id']:m for m in data['modules'].values()}
    html = (HERE/'tco.html').read_text('utf-8-sig')
    source_html = (HERE/'sources.html').read_text('utf-8-sig')
    main_doc, source_doc = Document(html), Document(source_html)
    all_nodes = list(main_doc.root.all()); source_nodes = list(source_doc.root.all())
    checks = []
    def check(name, condition):
        if not condition: raise AssertionError(name)
        checks.append(name)
    check('render_report_actual_output_bytes', all(digest(HERE/name)==value for name,value in report['output_sha256'].items()))
    check('render_report_actual_input_bytes', all(digest(ROOT/name)==value for name,value in report['input_files'].items()))
    ids = {n.attrs['id']:n for n in all_nodes if 'id' in n.attrs}
    source_ids = {n.attrs['id']:n for n in source_nodes if 'id' in n.attrs}
    check('all_html_ids_unique', len(ids)==sum('id' in n.attrs for n in all_nodes) and len(source_ids)==sum('id' in n.attrs for n in source_nodes))
    links = 0
    for name,nodes in [('tco.html',all_nodes),('sources.html',source_nodes)]:
        for node in nodes:
            if node.tag=='a' and 'href' in node.attrs:
                link = urlsplit(node.attrs['href']); target = unquote(link.path) or name
                check_target = ids if target=='tco.html' else source_ids if target=='sources.html' else {}
                if link.scheme or link.netloc or (link.fragment and unquote(link.fragment) not in check_target): raise AssertionError('坏链接：'+node.attrs['href'])
                links += 1
    checks.append('all_actual_href_targets_exist')
    for node in all_nodes:
        for value in node.attrs.values():
            for target in re.findall(r'url\(#([^)]*)\)',value or ''):
                if target not in ids:raise AssertionError('SVG片段不存在：'+target)
    checks.append('all_SVG_marker_fragments_exist')
    placements = [n for n in all_nodes if 'data-module' in n.attrs]
    check('all_expected_shared_M_placements', len(placements)==sum(len(p['m_ids']) for p in data['profiles']))
    snapshot=data['status_snapshot']
    status=ids['status-snapshot']
    check('status_is_plain_Chinese_table_without_raw_JSON',not list(status.all('pre')) and 'coverage_state' not in status.text() and 'validation_posture' not in status.text())
    rows=[node for node in status.all('tr') if 'data-evidence-row' in node.attrs]
    check('status_table_has_exactly_26_M_rows',len(rows)==26 and {node.attrs['data-evidence-row'] for node in rows}==set(modules))
    for row in rows:
        mid=row.attrs['data-evidence-row']; cells=list(row.all('td'))
        if len(cells)!=3 or cells[2].text()!=snapshot[mid]['remaining_work']:raise AssertionError('全局中文剩余说明缺失：'+mid)
        if any(snapshot[mid][key] in cells[1].text() for key in ('coverage_state','lifecycle','validation_posture')):raise AssertionError('状态未翻译：'+mid)
    checks.append('all_global_remaining_work_text_preserved_exactly')
    evidence_branches=[node for node in all_nodes if 'data-evidence-module' in node.attrs]
    check('one_evidence_branch_per_M_placement',len(evidence_branches)==len(placements))
    for branch in evidence_branches:
        mid=branch.attrs['data-evidence-module']
        remaining=[node for node in branch.all('p') if node.attrs.get('class')=='remaining-work']
        if len(remaining)!=1 or remaining[0].text()!=snapshot[mid]['remaining_work']:raise AssertionError('本M剩余说明缺失：'+mid)
        parent=branch.parent
        while parent is not None:
            if parent.attrs.get('id','').endswith(('-topic','-scope','-purpose')):raise AssertionError('证据状态混入TSP：'+mid)
            parent=parent.parent
    checks.append('all_per_M_evidence_outside_TSP_with_exact_remaining_work')
    expected_total_steps = 0; expected_total_edges = 0
    for profile in data['profiles']:
        branch = next(n for n in all_nodes if n.attrs.get('data-profile')==profile['id'])
        local = [n for n in branch.all() if 'data-module' in n.attrs]
        check('profile_members_'+profile['id'], [n.attrs['data-module'] for n in local]==profile['m_ids'])
        for node in local:
            m = modules[node.attrs['data-module']]; placement = node.attrs['id']
            svgs = list(node.all('svg')); check('one_svg_'+placement, len(svgs)==1)
            svg=svgs[0]
            if svg.attrs.get('id') != placement+'-svg':raise AssertionError('SVG深链ID缺失：'+placement)
            step_nodes = [n for n in svg.all('g') if 'data-step' in n.attrs]
            edge_nodes = [n for n in svg.all('g') if 'data-edge' in n.attrs]
            expected_edges=[(i,target,condition) for i,step in enumerate(m['steps'],1) for target,condition in step[2]]
            check('svg_nodes_'+placement, [n.attrs['data-step'] for n in step_nodes]==list(map(str,range(1,len(m['steps'])+1))))
            check('svg_edges_'+placement, [n.attrs['data-edge'] for n in edge_nodes]==[f'{i}-{target}' for i,target,_ in expected_edges])
            check('svg_edge_labels_'+placement, [n.text() for n in edge_nodes]==[condition for _,_,condition in expected_edges])
            check('svg_title_labels_'+placement, [n.text() for n in step_nodes]==[f'{i}. {step[0]}' for i,step in enumerate(m['steps'],1)])
            for i,step in enumerate(m['steps'],1):
                text=ids[f'{placement}-step-{i}'].text()
                if not all(str(part) in text for part in step[:2]):raise AssertionError('IPO正文漂移：'+placement)
                if not all(f'→ 第{target}步：{condition}' in text for target,condition in step[2]):raise AssertionError('IPO去向漂移：'+placement)
            expected_total_steps+=len(m['steps']);expected_total_edges+=len(expected_edges)
    checks.append('all_IPO_steps_and_transitions_match_actual_data')
    docs=json.loads(source_ids['documents'].text())
    catalog=json.loads((ROOT/data['source_catalog']).read_text())
    for sid,item in catalog['by_source_id'].items():
        content=(ROOT/item['snapshot_path']).read_text('utf-8-sig')
        if docs[sid]['content']!=content:raise AssertionError('内嵌下载原文漂移：'+sid)
        for i,line in enumerate(content.splitlines(),1):
            actual=source_ids['source-'+sid+'-L'+str(i)].text()
            if actual != f'{i:04d}'+line:raise AssertionError('可见来源行漂移：'+sid)
    checks.append('all_98_visible_sources_and_embedded_downloads_match_snapshots')
    for statement in data['statements']:
        node=source_ids['statement-'+statement['id']]
        if statement['text'] not in node.text():raise AssertionError('可见陈述漂移：'+statement['id'])
    checks.append('all_354_visible_statements_match_KYM')
    check('markdown_download_matches_actual_md', docs['tco-markdown']['content']==(HERE/'tco.md').read_text())
    check('all_page_utf8_BOM_and_meta',all((HERE/name).read_bytes().startswith(b'\xef\xbb\xbf') and '<meta charset="utf-8">' in content for name,content in [('tco.html',html),('sources.html',source_html)]))
    check('actual_inline_main_script_matches_checked_template',hashlib.sha256(list(main_doc.root.all('script'))[-1].text().strip().encode()).hexdigest()==json.loads((HERE/'template-check.json').read_text())['template_sha256'])
    check('actual_inline_source_script_matches_checked_template',hashlib.sha256(list(source_doc.root.all('script'))[-1].text().strip().encode()).hexdigest()==json.loads((HERE/'template-check.json').read_text())['source_template_sha256'])
    markdown=(HERE/'tco.md').read_text()
    blocks=re.findall(r'```mermaid\n(.*?)\n```',markdown,re.S)
    check('Markdown_plain_Chinese_status_table','| M | 已有证据能说明什么 | 还需补什么 |' in markdown and '```json' not in markdown and all(value['remaining_work'].replace('|',r'\|') in markdown for value in snapshot.values()))
    check('one_mermaid_per_placement',len(blocks)==len(placements))
    for block,node in zip(blocks,placements):
        m=modules[node.attrs['data-module']]
        nodes=re.findall(r'^  S(\d+)\["(.*)"\]$',block,re.M)
        edges=re.findall(r'^  S(\d+) -->\|"(.*)"\| S(\d+)$',block,re.M)
        expected_nodes=[(str(i),f'{i}. '+step[0].replace(chr(34),chr(39))) for i,step in enumerate(m['steps'],1)]
        expected_edges=[(str(i),condition.replace(chr(34),chr(39)),str(target)) for i,step in enumerate(m['steps'],1) for target,condition in step[2]]
        if nodes!=expected_nodes or edges!=expected_edges:raise AssertionError('Markdown图漂移：'+node.attrs['id'])
    checks.append('all_Markdown_mermaid_nodes_edges_and_conditions_match_data')
    canonical_steps=sum(len(m['steps']) for m in modules.values());canonical_edges=sum(len(s[2]) for m in modules.values() for s in m['steps'])
    result={'schema':'quality_tco_reader_actual_check.v1','checker_sha256':digest(Path(__file__)),'verdict':'pass','check_count':len(checks),'checks':checks,'counts':{'canonical_modules':len(modules),'canonical_steps':canonical_steps,'canonical_edges':canonical_edges,'placements':len(placements),'placement_steps':expected_total_steps,'placement_edges':expected_total_edges,'hrefs':links},'bindings':{name:digest(HERE/name) for name in ['render.py','check-template.js','template-check.json','tco.md','tco.html','sources.html','render-report.json']},'input_sha256':digest(data_path),'evidence_type':'作者侧实际文件静态及模板函数对照','actual_browser_validation':'not_observed'}
    (HERE/'actual-check.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({key:result[key] for key in ['verdict','check_count','counts','actual_browser_validation']},ensure_ascii=False))


if __name__=='__main__':main()
