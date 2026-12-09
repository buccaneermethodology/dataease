import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const root='/Users/xiaomei/Documents/projects/dataease'
const output=path.dirname(new URL(import.meta.url).pathname)
const require=createRequire(root+'/core/core-frontend/package.json')
const ts=require('typescript')
const baseline=JSON.parse(fs.readFileSync(output+'/baseline-bindings.json','utf8'))
const sha=value=>createHash('sha256').update(value).digest('hex')
function assertions(source){
 const ast=ts.createSourceFile('check.mjs',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
 const found=[]
 function visit(node){
  if(ts.isCallExpression(node)&&/^(?:assert(?:\.|\[|$)|check$|sameErrors$)/.test(node.expression.getText(ast)))found.push(node.getText(ast))
  ts.forEachChild(node,visit)
 }
 visit(ast);return found
}
const rows=[]
for(const row of baseline.sources){
 const before=execFileSync('tar',['-xOf',output+'/test-baseline-r001.tar.gz',row.path],{maxBuffer:8*1024*1024}).toString()
 const after=fs.readFileSync(root+'/'+row.path,'utf8')
 const original=assertions(before),current=assertions(after)
 if(JSON.stringify(original)!==JSON.stringify(current))throw Error('ASSERTION_DRIFT '+row.path)
 rows.push({path:row.path,before_sha256:sha(before),after_sha256:sha(after),assertion_calls:original.length,original_assertion_sources_match:true,original_assertions_sha256:sha(JSON.stringify(original))})
}
fs.writeFileSync(output+'/assertion-preservation-r001.json',JSON.stringify({rows,status:'pass',scope:'六维护文件与两只读helper脚本的assert/check/sameErrors调用原文/顺序，原fixture与expected另由固定输入保护'},null,2)+'\n')
console.log(JSON.stringify(rows.map(({path,assertion_calls})=>({path,assertion_calls}))))
