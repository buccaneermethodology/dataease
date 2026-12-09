(async () => {
// 仅检验阅读器脚本在最小 DOM 替身上的模板行为，不是实际浏览器观察。
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const assert = require('node:assert/strict')
const render = fs.readFileSync(path.join(__dirname, 'render.py'), 'utf8')
const script = render.match(/\nJS = r'''\n([\s\S]*?)\n'''/)[1]
class Element {
  constructor(id, kind, dataset = {}, parent = null) {
    this.id = id; this.tagName = kind; this.dataset = dataset; this.parentElement = parent
    this.hidden = false; this.open = false; this.listeners = {}; this.children = []; this.textContent = ''
    if (parent) parent.children.push(this)
  }
  closest(selector) {
    for (let node = this; node; node = node.parentElement) {
      if (selector === '[hidden]' && node.hidden) return node
      if (selector === '[data-profile]' && node.dataset.profile) return node
    }
    return null
  }
  addEventListener(type, handler) { this.listeners[type] = handler }
  scrollIntoView() { this.scrolled = true }
}
const p1 = new Element('profile-TP-01', 'DETAILS', {profile:'TP-01'})
const p2 = new Element('profile-TP-02', 'DETAILS', {profile:'TP-02'})
const m1 = new Element('profile-TP-01-m1', 'DETAILS', {module:'M1', search:'M1 第一能力 保存'}, p1)
const m10 = new Element('profile-TP-01-m10', 'DETAILS', {module:'M10', search:'M10 第十能力 M1 引用 查询'}, p1)
const shared = new Element('profile-TP-02-m1', 'DETAILS', {module:'M1', search:'M1 第一能力 保存'}, p2)
const scope = new Element('profile-TP-01-m10-scope', 'DETAILS', {}, m10)
const process = new Element('profile-TP-01-m10-ipo', 'DETAILS', {}, scope)
const deep = new Element('profile-TP-01-m10-step-2', 'LI', {}, process)
const profiles = [p1,p2], modules = [m1,m10,shared]
const details = [...profiles,...modules,scope,process]
const form = new Element('filters', 'FORM')
form.elements = {profile:{value:''},module:{value:''},query:{value:''}}
form.reset = () => Object.values(form.elements).forEach(field => {field.value = ''})
const result = new Element('result', 'P')
const buttons = ['expand','level','collapse','clear'].map(id => new Element(id,'BUTTON'))
const nodes = [form,result,...buttons,...details,deep]
const byId = Object.fromEntries(nodes.map(node => [node.id,node]))
const windowListeners = {}
const context = {
  document: {
    querySelector: selector => byId[selector.slice(1)],
    querySelectorAll: selector => selector==='[data-profile]' ? profiles : selector==='[data-module]' ? modules : selector==='details[data-expand]' ? details : [],
    addEventListener:()=>{},
    getElementById: id => byId[id]
  },
  window:{addEventListener:(type,handler)=>{windowListeners[type]=handler}},
  location:{hash:''},requestAnimationFrame:callback=>callback()
}
vm.runInNewContext(script,context)
function input(fields) { form.reset(); for (const [key,value] of Object.entries(fields)) form.elements[key].value=value; form.listeners.input() }
input({module:'M1'})
assert.equal(m1.hidden,false);assert.equal(shared.hidden,false);assert.equal(m10.hidden,true)
input({query:'M1'})
assert.equal(m1.hidden,false);assert.equal(m10.hidden,true, 'M10 正文提及 M1 也不能冒充精确编号')
input({query:'M10'})
assert.equal(m1.hidden,true);assert.equal(m10.hidden,false)
input({query:'保存'})
assert.equal(m1.hidden,false);assert.equal(m10.hidden,true)
input({profile:'TP-02',module:'M1'})
assert.equal(p1.hidden,true);assert.equal(shared.hidden,false)
input({query:'TP-01'})
assert.equal(p1.hidden,false);assert.equal(p2.hidden,true)
input({query:'不存在'})
assert.equal(p1.hidden,true);assert.equal(p2.hidden,true)
context.location.hash='#'+deep.id;windowListeners.hashchange()
assert.equal(form.elements.query.value,'');assert.equal(p1.hidden,false)
for (const node of [p1,m10,scope,process]) assert.equal(node.open,true)
assert.equal(deep.scrolled,true)
byId.collapse.listeners.click()
assert(details.every(node => node.open===false))
byId.level.listeners.click()
assert(profiles.every(node => node.open));assert(modules.every(node=>!node.open))
byId.level.listeners.click()
assert(modules.every(node=>node.open));assert.equal(scope.open,false)
byId.expand.listeners.click();assert(details.every(node=>node.open))
const sourceScript = render.match(/\nSOURCE_JS = r'''\n([\s\S]*?)\n'''/)[1]
const sourceDetails = new Element('source-doc', 'DETAILS')
const sourceLine = new Element('source-doc-L1', 'SPAN', {}, sourceDetails)
const sourceButton = new Element('download', 'BUTTON', {download:'doc'})
const documentData = new Element('documents', 'SCRIPT')
documentData.textContent = JSON.stringify({doc:{name:'中文 原文.md',mime:'text/plain',content:'中文 空格与原文'}})
let downloadedBlob, downloadLink, revoked = false
const sourceContext = {
  document:{
    querySelector:()=>documentData, querySelectorAll:()=>[sourceButton],
    getElementById:id=>id===sourceLine.id?sourceLine:null,
    addEventListener:()=>{}, createElement:()=>{downloadLink = new Element('a','A');downloadLink.click=()=>{downloadLink.clicked=true};return downloadLink}
  },
  window:{addEventListener:()=>{}}, location:{hash:'#source-doc-L1'},
  requestAnimationFrame:callback=>callback(), setTimeout:callback=>callback(), Blob,
  URL:{createObjectURL:blob=>{downloadedBlob=blob;return 'blob:checked'},revokeObjectURL:()=>{revoked=true}}
}
vm.runInNewContext(sourceScript,sourceContext)
assert.equal(sourceDetails.open,true);assert.equal(sourceLine.scrolled,true)
sourceButton.listeners.click()
assert.equal(downloadedBlob.type,'text/plain;charset=utf-8')
const downloadedBytes = new Uint8Array(await downloadedBlob.arrayBuffer())
assert.deepEqual([...downloadedBytes.slice(0,3)],[0xef,0xbb,0xbf])
assert.equal(new TextDecoder().decode(downloadedBytes),'中文 空格与原文')
assert.equal(downloadLink.download,'中文 原文.md');assert.equal(downloadLink.clicked,true);assert.equal(revoked,true)
const output = {
  schema:'quality_tco_reader_template_check.v1',
  template_sha256:require('node:crypto').createHash('sha256').update(script).digest('hex'),
  source_template_sha256:require('node:crypto').createHash('sha256').update(sourceScript).digest('hex'),
  verdict:'pass',
  checked:['exact_M_select','exact_M_keyword_without_M10_false_positive','own_text_keyword','exact_TP_select_and_query','no_matches','hash_resets_blocking_filter_and_reveals_ancestors','expand_one_layer','expand_current','collapse_current','source_hash_reveals_ancestors','UTF8_BOM_and_charset_Blob_download'],
  evidence_type:'模板脚本最小DOM替身函数检查',
  actual_browser_validation:'not_observed'
}
fs.writeFileSync(path.join(__dirname,'template-check.json'),JSON.stringify(output,null,2)+'\n')
console.log(JSON.stringify(output))

})().catch(error => { console.error(error); process.exitCode = 1 })
