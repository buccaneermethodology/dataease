#!/usr/bin/env python3
"""把本次候选 KYM 与精确来源目录渲染为单文件离线阅读页。

页面样式、原生 details 与来源 dialog 适配自用户指定的方案 B 阅读器；
不依赖该参考项目运行，也不包含其业务模型。
"""

import argparse
import hashlib
import json
import re
from html import escape
from pathlib import Path


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def text(value):
    return escape(str(value), quote=True)


def digest(value):
    return hashlib.sha256(value).hexdigest()


def render(model_path, catalog_path, markdown_path, output_path):
    raw = model_path.read_bytes()
    model = json.loads(raw)
    catalog = load(catalog_path)
    records = {s["id"]: s for s in model["statements"]}
    if len(records) != len(model["statements"]):
        raise ValueError("statement id 重复")
    nodes_by_id = {}

    def register(node):
        if node["id"] in nodes_by_id:
            raise ValueError(f"node id 重复：{node['id']}")
        nodes_by_id[node["id"]] = node
        for child in node.get("children", []):
            register(child)

    register(model["tree"])
    index = catalog.get("reader_index", {})
    profiles = index.get("profiles", [])
    modules = index.get("modules", [])
    profile_ids = [p["id"] for p in profiles]
    module_ids = [m["id"] for m in modules]
    if len(set(profile_ids)) != len(profile_ids) or len(set(module_ids)) != len(module_ids):
        raise ValueError("reader_index 的 TP/M id 重复")
    module_aliases = {}
    for key in module_ids:
        alias = f'M{int(key[8:])}' if re.fullmatch(r'function[0-9]+', key) else key
        if alias in module_aliases and module_aliases[alias] != key:
            raise ValueError(f"M 展示编号不唯一：{alias}")
        module_aliases[alias] = key

    def canonical_module(key):
        if key in module_ids:
            return key
        if key in module_aliases:
            return module_aliases[key]
        raise ValueError(f"TP 引用未知 M：{key}")

    for entry in profiles + modules:
        for key in entry.get("node_ids", []):
            if key not in nodes_by_id:
                raise ValueError(f"reader_index 引用未知 node：{key}")
        for key in entry.get("statement_ids", []):
            if key not in records:
                raise ValueError(f"reader_index 引用未知 statement：{key}")
    for entry in profiles:
        for key in entry.get("m_ids", []):
            canonical_module(key)

    documents = {}
    source_digests = {}
    for source_id, item in catalog["by_source_id"].items():
        manifest = load(Path(item["manifest_path"]))
        snapshot_path = Path(item["snapshot_path"])
        snapshot = snapshot_path.read_bytes()
        actual = digest(snapshot)
        if manifest["source_id"] != source_id or item.get("source_id", source_id) != source_id:
            raise ValueError(f"来源身份不一致：{source_id}")
        if actual != item["snapshot_sha256"].removeprefix("sha256:") or manifest["digest"] != f"sha256:{actual}":
            raise ValueError(f"来源摘要不一致：{source_id}")
        lines = snapshot.decode("utf-8-sig").splitlines()
        documents[source_id] = {
            "title": f"{manifest['original_name']} · {source_id}",
            "path": item["original_path"],
            "snapshot_path": item["snapshot_path"],
            "download_name": snapshot_path.name,
            "content": snapshot.decode("utf-8-sig"),
            "lines": lines,
        }
        source_digests[source_id] = actual
    documents["markdown"] = {"title": "KYM Markdown", "path": str(markdown_path), "download_name": markdown_path.name, "content": markdown_path.read_text(encoding="utf-8-sig")}
    documents["revision-json"] = {"title": "KYM 候选 JSON", "path": str(model_path), "download_name": model_path.name, "content": raw.decode("utf-8-sig")}
    reference_count = 0

    def render_ref(ref):
        nonlocal reference_count
        key = ref["source_id"]
        doc = documents[key]
        first, last = ref["start_line"], ref["end_line"]
        if not isinstance(first, int) or not isinstance(last, int) or not 1 <= first <= last <= len(doc["lines"]):
            raise ValueError(f"来源行号无效：{key} {first}–{last}")
        reference_count += 1
        return f'<a href="#document-reader" data-document="{text(key)}" data-first="{first}" data-last="{last}" title="{text(doc["path"])}">{text(doc["title"])} · 第 {first}–{last} 行</a>'

    module_nodes = {key: {n for m in modules if m["id"] == key for n in m.get("node_ids", [])} for key in module_ids}
    module_statements = {key: {n for m in modules if m["id"] == key for n in m.get("statement_ids", [])} for key in module_ids}
    profile_nodes = {p["id"]: set(p.get("node_ids", [])) for p in profiles}
    profile_statements = {p["id"]: set(p.get("statement_ids", [])) for p in profiles}
    profile_modules = {p["id"]: {canonical_module(m) for m in p.get("m_ids", [])} for p in profiles}
    rendered_statements = []

    def attrs(mods, profs):
        aliases = {f'M{int(m[8:])}' for m in mods if re.fullmatch(r'function[0-9]+', m)}
        return f' data-m="{text(" ".join(sorted(mods | aliases)))}" data-profiles="{text(" ".join(sorted(profs)))}"'

    def statement(item, mods, profs):
        key, support = item["id"], item["support_status"]
        mods = mods | {m for m in module_ids if key in module_statements[m]}
        profs = profs | {p for p in profile_ids if key in profile_statements[p] or mods & profile_modules[p]}
        body = item["text"]
        if support == "inferred" and not body.rstrip().endswith(("（推断）", "(推断)")):
            body += "（推断）"
        body = text(body)
        if support in ("unresolved", "disputed", "unknown"):
            body = f"<strong>待确认：{body}</strong>"
        evidence = "".join(f"<li>{render_ref(r)}</li>" for r in item.get("source_refs", []))
        rendered_statements.append(key)
        return f'<article class="statement" data-status="{text(support)}" data-statement="{text(key)}"{attrs(mods, profs)}><p>{body}</p><details class="source"><summary>看出处 · {text(key)}</summary><ul>{evidence or "<li>此项暂无来源记录；保留候选边界。</li>"}</ul></details></article>'

    def node_html(node, section, level, inherited_mods=frozenset(), inherited_profiles=frozenset()):
        key = node["id"]
        mods = set(inherited_mods) | {m for m in module_ids if key in module_nodes[m]}
        profs = set(inherited_profiles) | {p for p in profile_ids if key in profile_nodes[p]}
        profs |= {p for p in profile_ids if mods & profile_modules[p]}
        own = [records[r] for r in node.get("statement_refs", [])]
        cards = "".join(statement(item, mods, profs) for item in own)
        children = "".join(node_html(c, section, level + 1, mods, profs) for c in node.get("children", []))
        flags = {s["support_status"] for s in own}
        badges = "".join(f'<span class="flag {text(flag)}">{label}</span>' for flag, label in [("unresolved", "待确认"), ("disputed", "差异待审"), ("inferred", "推断")] if flag in flags)
        initial = " open" if level == 1 else ""
        return f'<details class="node level-{level} {text(section)}" id="{text(key)}" data-title="{text(node["title"])}" data-node data-section="{text(section)}" data-level="{level}"{attrs(mods, profs)}{initial}><summary tabindex="0"><span class="node-label">{text(node["title"])}</span>{badges}</summary><div class="body">{cards}{children}</div></details>'

    sections = model["tree"]["children"]
    tree = "".join(node_html(n, n["id"], 1) for n in sections)
    missing = set(records) - set(rendered_statements)
    if missing:
        raise ValueError(f"存在未挂到树上的 statement：{sorted(missing)}")
    nav = "".join(f'<button class="map-button {text(n["id"])}" type="button" data-jump="{text(n["id"])}"><strong>{text(n["title"])}</strong><span>展开并定位该分支</span></button>' for n in sections)
    profile_options = "".join(f'<option value="{text(p["id"])}">{text(p["id"])} · {text(p.get("title", p["id"]))}</option>' for p in profiles)
    section_options = "".join(f'<option value="{text(n["id"])}">{text(n["title"])}</option>' for n in sections)
    embedded = json.dumps(documents, ensure_ascii=True, separators=(",", ":")).replace("<", r"\u003c")
    replacements = {"TREE": tree, "NAV": nav, "REVISION": text(model["revision"]), "DIGEST": digest(raw), "TOTAL": str(len(nodes_by_id) - 1), "QUESTION_COUNT": str(sum(s["support_status"] in ("unresolved", "disputed", "unknown") for s in records.values())), "DOCUMENTS": embedded, "PROFILES": profile_options, "SECTIONS": section_options}
    # 只替换模板本身的占位符，不能二次替换用户正文内的同形文字。
    page = re.sub(r"\{\{([A-Z_]+)\}\}", lambda match: replacements[match[1]], PAGE)
    output_path.write_text(page, encoding="utf-8-sig")
    return {"schema": "kym_reader_render_report_v1", "model_sha256": digest(raw), "markdown_sha256": digest(markdown_path.read_bytes()), "catalog_sha256": digest(catalog_path.read_bytes()), "output_sha256": digest(output_path.read_bytes()), "node_count": len(nodes_by_id) - 1, "statement_count": len(records), "reference_count": reference_count, "source_count": len(source_digests), "source_sha256_by_id": source_digests, "profile_ids": profile_ids, "module_ids": module_ids, "checks": {"source_id_binding": "pass", "source_snapshot_digest": "pass", "reference_line_range": "pass", "all_statements_in_tree": "pass"}, "browser_validation": "not_observed_host_file_policy_denial_no_bypass", "claim_ceiling": "候选阅读页生成及静态检查；非浏览器或产品验收"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for flag in ("model", "source-catalog", "markdown", "output", "report"):
        parser.add_argument("--" + flag, type=Path, required=True)
    args = parser.parse_args()
    result = render(args.model, args.source_catalog, args.markdown, args.output)
    args.report.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: result[k] for k in ("node_count", "statement_count", "reference_count", "source_count", "browser_validation")}, ensure_ascii=False))


PAGE = r"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>DataEase · 质量修复 Goal KYM</title>
<style>
:root{color-scheme:light;--ink:#202a39;--muted:#4e5b6e;--paper:#f3f5fa;--line:#d4dbe7;--navy:#1a3561}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.6 system-ui,"PingFang SC","Microsoft YaHei",sans-serif}
.shell{width:min(1180px,100% - 40px);margin:auto}
header{background:#14213d;color:#f4f7ff;padding:28px 0 32px}
header h1{margin:0;font-size:clamp(29px,5vw,49px);line-height:1.2;letter-spacing:-.04em}
header p{color:#dbe4f7;margin:11px 0 0}
header a{color:#c6dbff}
header small{display:block;margin-bottom:8px;color:#dbe4f7}
main{margin:22px auto 46px!important}
.map{display:grid;grid-template-columns:minmax(155px,2fr) repeat(3,minmax(0,3fr));gap:12px;position:relative;align-items:stretch}
.map::before{content:"";position:absolute;top:50%;left:5%;right:5%;height:2px;background:#bbc7da}
.map-root,.map-button{isolation:isolate;position:relative;border:2px solid var(--accent,#253f6a);border-radius:10px;padding:12px 15px;text-align:left;background:var(--tint,#253f6a);color:var(--accent,#fff)}
.map-root{color:white}
.map-button{cursor:pointer;min-width:0}
.map strong,.map span{display:block}
.map strong{font-size:1.04rem}
.map span{font-size:.83rem;line-height:1.45}
.customer{--accent:#75511a;--tint:#fff5df}
.product{--accent:#1b527a;--tint:#e9f4ff}
.project{--accent:#296250;--tint:#e9f7f1}
.toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin:22px 0 9px;padding:13px;border:1px solid var(--line);border-radius:10px;background:white}
label{font-size:.82rem;display:flex;flex-direction:column;gap:3px;color:var(--muted)}
.search{flex:1;min-width:min(250px,100%)}
input,select,button{font:inherit;color:inherit}
input,select,.action{height:40px;border:1px solid #9aa8be;border-radius:7px;padding:6px 10px;background:white}
.action{cursor:pointer;font-size:.85rem}
button:hover,summary:hover{filter:brightness(.97)}
:focus-visible{outline:3px solid #2167c1;outline-offset:2px}
.results{margin:8px 2px 14px;color:var(--muted);font-size:.88rem}
.node{min-width:0;scroll-margin-top:12px}
summary{cursor:pointer}
.node>summary{padding:8px 11px;border:1px solid var(--line);border-radius:7px;background:white;overflow-wrap:anywhere}
.node>summary::marker{color:var(--accent,#334e78)}
.node>summary:target,.node:target>summary{outline:2px solid var(--accent);outline-offset:1px}
.node .node-label{font-weight:650}
.node.level-1>summary{font-size:1.13rem;border-color:var(--accent);background:var(--tint);color:var(--accent)}
.node.level-2>summary{background:#fafbfe;font-weight:600}
.body{position:relative;margin:7px 0 9px 13px;padding:0 0 0 16px;border-inline-start:2px solid var(--line)}
.body>.node{margin:8px 0;position:relative}
.body>.node::before{position:absolute;content:"";height:2px;width:16px;left:-16px;top:21px;background:var(--line)}
.tree>.node{margin:12px 0}
.statement{padding:8px 12px;margin:8px 0;background:white;border:1px solid var(--line);border-radius:7px;overflow-wrap:anywhere}
.statement p{margin:0}
.statement[data-status="unresolved"],.statement[data-status="disputed"]{border-inline-start:4px solid #a95114;background:#fff9ee}
.flag{margin-left:8px;font-size:.75rem;font-weight:600;padding:1px 6px;border-radius:4px;color:#66300a;background:#fde6bf;white-space:nowrap}
.flag.inferred{color:#335581;background:#e8eef9}
.source{margin-top:5px;color:var(--muted);font-size:.8rem}
.source ul{margin:4px 0 0;padding-left:1.6rem}
.source a,footer a{color:#17578c}
.scope-note{color:var(--muted);font-size:.86rem}
.statement[data-status="unknown"]{border-inline-start:4px solid #a95114;background:#fff9ee}
.statement strong{font-weight:750}
.toolbar select{max-width:340px}
@media(max-width:700px){.toolbar select{max-width:100%}}
footer{border-top:1px solid var(--line);margin-top:24px;padding-top:13px;color:var(--muted);font-size:.85rem}
footer code{overflow-wrap:anywhere}
.reader{width:min(900px,100% - 24px);max-height:85vh;padding:0;color:var(--ink);border:1px solid var(--line);border-radius:10px}
.reader::backdrop{background:#14213d99}
.reader-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:14px 16px;border-bottom:1px solid var(--line)}
.reader-head h2{margin:0;font-size:1.1rem;overflow-wrap:anywhere}
.reader-head p{margin:4px 0 0;color:var(--muted);font-size:.8rem;overflow-wrap:anywhere}
.reader-head form{margin:0}
.reader-actions{margin:8px 16px 0}
.reader-actions button{height:auto}
.reader pre{margin:8px 16px 16px;padding:12px;background:var(--paper);border-radius:7px;
  max-height:55vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;
  font:14px/1.65 "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif}
@media(max-width:700px){
 .shell{width:calc(100% - 24px)}
 .map{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 .map::before{display:none}
 .map-root{grid-column:1/-1;text-align:center;padding:5px}
 .map-button{padding:7px 6px}
 .map strong{font-size:.91rem}.map span{font-size:.76rem}
 .toolbar{gap:8px;padding:9px}
 .search{flex-basis:100%}
 input,select,.action{max-width:100%;padding-inline:7px}
 .body{margin-inline-start:6px;padding-inline-start:8px}
 .body>.node::before{left:-8px;width:8px}
 .node>summary{padding:7px}
}
@media print{
 header{background:white;color:#222;padding:0}
 header p,header small{color:#222}
 .map,.toolbar,.results{display:none}
 main{margin:0 auto!important}
 .statement{break-inside:avoid}
}
</style>
</head>
<body>
<header><div class="shell">
<small>KYM 重建候选 · 草稿 {{REVISION}}</small>
<h1>DataEase · 质量修复 Goal</h1>
<p>按完整 KYM 树阅读需求、单功能 M、候选实施切片和历史进度。当前为重建候选材料，原 Goal 仍暂停；本页不代表产品验收。候选包审核仍阻断，草稿 r007 未正式入库；JSON 校验和 Markdown 渲染通过不等于完整候选包就绪。</p>
</div></header>
<main class="shell">
<nav class="map" aria-label="思维导图主分支">
<div class="map-root"><strong>KYM</strong><span>质量修复全貌</span></div>
{{NAV}}
</nav>
<div class="toolbar" aria-label="导图筛选">
<label class="search">搜索节点和正文<input id="query" type="search" placeholder="例如 M1、M10、CR-21、保存"></label>
<label>主分支<select id="section-filter"><option value="">全部</option>{{SECTIONS}}</select></label>
<label>内容筛选<select id="filter"><option value="">全部</option><option value="questions">待确认及差异</option><option value="inferred">推断</option></select></label>
<label>实施切片<select id="profile-filter"><option value="">全部（含全局）</option>{{PROFILES}}</select></label>
<button class="action" id="layer" type="button">再展开一层</button>
<button class="action" id="expand" type="button">展开可见节点</button>
<button class="action" id="collapse" type="button">收起全部</button>
<button class="action" id="reset" type="button">复位视图</button>
</div>
<p class="scope-note">切片筛选只展示已明确关联的需求和 M；跨切片共用同一 M 编号。全局问题不会自动算到每个切片。</p>
<p class="results" id="results" aria-live="polite">{{TOTAL}} 个分支节点 · {{QUESTION_COUNT}} 项待确认或差异</p>
<noscript><p>可点击节点逐层展开。搜索、筛选和打开引用原文需要启用 JavaScript。</p></noscript>
<div class="tree" id="tree">{{TREE}}</div>
<footer>
<p>在本页查看 <a href="#document-reader" data-document="markdown">Markdown</a> 或 <a href="#document-reader" data-document="revision-json">KYM 候选 JSON</a>。</p>
<p>候选 JSON 摘要 <code>sha256:{{DIGEST}}</code></p>
</footer>
</main>
<dialog class="reader" id="document-reader" aria-labelledby="reader-title">
  <div class="reader-head">
    <div><h2 id="reader-title"></h2><p id="reader-location"></p></div>
    <form method="dialog"><button class="action" type="submit" autofocus>关闭</button></form>
  </div>
  <div class="reader-actions"><button class="action" id="reader-toggle" type="button" hidden>查看全文</button> <button class="action" id="reader-download" type="button">下载全文</button></div>
  <pre id="reader-content" tabindex="0"></pre>
</dialog>
<script type="application/json" id="embedded-documents">{{DOCUMENTS}}</script>
<script>
const tree = document.querySelector("#tree");
const nodes = [...tree.querySelectorAll("[data-node]")];
const query = document.querySelector("#query");
const scope = document.querySelector("#section-filter");
const filter = document.querySelector("#filter");
const profile = document.querySelector("#profile-filter");
const results = document.querySelector("#results");
const initial = results.textContent;
let savedOpen = null;
function values(element, key) { return (element.dataset[key] || "").split(/\s+/).filter(Boolean); }
function matchesWords(value, element, words) {
  return words.every(word => /^m[0-9]+$/i.test(word)
    ? values(element, "m").some(id => id.toLocaleLowerCase() === word)
    : value.includes(word));
}
function matchesProfile(element) { return !profile.value || values(element, "profiles").includes(profile.value); }
function update() {
  const words = query.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const mode = filter.value;
  const filtering = Boolean(words.length || scope.value || mode || profile.value);
  if (filtering && savedOpen === null) savedOpen = new Set(nodes.filter(node => node.open));
  let matches = 0;
  function show(node) {
    const inScope = !scope.value || node.dataset.section === scope.value;
    const title = node.dataset.title.toLocaleLowerCase();
    const cards = [...node.querySelectorAll(":scope > .body > .statement")];
    let match = inScope && matchesProfile(node) && !mode && matchesWords(title, node, words);
    for (const card of cards) {
      const cardText = `${title} ${card.querySelector("p").textContent.toLocaleLowerCase()}`;
      const status = card.dataset.status;
      const statusMatches = !mode || (mode === "questions"
        ? ["unresolved", "disputed", "unknown"].includes(status) : status === mode);
      const include = inScope && matchesProfile(card) && statusMatches && matchesWords(cardText, card, words);
      card.hidden = !include;
      match ||= include;
    }
    let children = false;
    for (const child of node.querySelectorAll(":scope > .body > [data-node]")) children = show(child) || children;
    node.hidden = !match && !children;
    if (match) matches += 1;
    if (filtering) node.open = !node.hidden;
    return !node.hidden;
  }
  for (const branch of tree.children) show(branch);
  if (!filtering && savedOpen !== null) {
    for (const node of nodes) node.open = savedOpen.has(node);
    savedOpen = null;
  }
  const selected = profile.selectedOptions[0].textContent;
  results.textContent = filtering
    ? (matches ? `匹配 ${matches} 个节点，保留到匹配处的路径。${profile.value ? `当前切片：${selected}。` : ""}` : "没有匹配的节点。")
    : initial;
}
function reset() {
  query.value = ""; scope.value = ""; filter.value = ""; profile.value = "";
  update(); savedOpen = null;
  for (const node of nodes) node.open = node.dataset.level === "1";
}
function jump(key, focus = false) {
  const section = document.getElementById(key);
  if (!section?.matches("[data-node]")) return;
  if (section.hidden) reset();
  let parent = section;
  while (parent) { parent.open = true; parent = parent.parentElement.closest("[data-node]"); }
  if (focus) section.querySelector("summary").focus({preventScroll:true});
  section.scrollIntoView({block:"start"});
}
query.addEventListener("input", update);
for (const element of [scope, filter, profile]) element.addEventListener("change", update);
document.querySelector("#reset").addEventListener("click", reset);
document.querySelector("#expand").addEventListener("click", () => {
  for (const node of nodes) if (!node.hidden) node.open = true;
});
document.querySelector("#layer").addEventListener("click", () => {
  const next = nodes.filter(node => !node.hidden && !node.open && !node.parentElement.closest("[data-node]:not([open])"));
  for (const node of next) node.open = true;
});
document.querySelector("#collapse").addEventListener("click", () => { for (const node of nodes) node.open = false; });
for (const button of document.querySelectorAll("[data-jump]")) button.addEventListener("click", () => jump(button.dataset.jump, true));
window.addEventListener("hashchange", () => jump(decodeURIComponent(location.hash.slice(1))));
if (location.hash) jump(decodeURIComponent(location.hash.slice(1)));

const reader = document.getElementById("document-reader");
const readerTitle = document.getElementById("reader-title");
const readerLocation = document.getElementById("reader-location");
const readerContent = document.getElementById("reader-content");
const readerToggle = document.getElementById("reader-toggle");
let documents;
let openedDocument;
let opener;

function displayDocument(showFull) {
  const {doc, first, last} = openedDocument;
  readerTitle.textContent = doc.title;
  readerToggle.hidden = !doc.lines;
  if (doc.lines) {
    const start = showFull ? 1 : first;
    const end = showFull ? doc.lines.length : last;
    const cited = first === last ? `第 ${first} 行` : `第 ${first}–${last} 行`;
    readerLocation.textContent = `${doc.path} · 引用 ${cited}`;
    const width = String(end).length;
    readerContent.textContent = doc.lines.slice(start - 1, end)
      .map((line, index) => `${String(start + index).padStart(width, " ")}  ${line}`).join("\n");
    readerToggle.textContent = showFull ? "只看引用段落" : "查看全文";
  } else {
    readerLocation.textContent = `${doc.path} · KYM 候选稿 · {{REVISION}}`;
    readerContent.textContent = doc.content;
  }
  readerContent.scrollTop = 0;
}

document.addEventListener("click", event => {
  const link = event.target.closest("a[data-document]");
  if (!link) return;
  event.preventDefault();
  documents ??= JSON.parse(document.getElementById("embedded-documents").textContent);
  opener = link;
  openedDocument = {
    doc: documents[link.dataset.document],
    first: Number(link.dataset.first),
    last: Number(link.dataset.last),
  };
  displayDocument(false);
  if (typeof reader.showModal === "function") reader.showModal();
  else reader.setAttribute("open", "");
});
document.getElementById("reader-download").addEventListener("click", () => {
  const doc = openedDocument.doc;
  const blob = new Blob([doc.content], {type:"text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a"); link.href = url;
  link.download = doc.download_name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
readerToggle.addEventListener("click", () => {
  displayDocument(readerToggle.textContent === "查看全文");
});
reader.addEventListener("close", () => opener?.focus({preventScroll:true}));
</script>
</body>
</html>
"""


if __name__ == "__main__":
    main()
