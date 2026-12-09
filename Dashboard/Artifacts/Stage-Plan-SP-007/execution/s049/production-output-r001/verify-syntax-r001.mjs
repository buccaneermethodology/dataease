import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
const require=createRequire('/Users/xiaomei/Documents/projects/dataease/core/core-frontend/package.json')
const {parse,compileScript}=require('@vue/compiler-sfc')
const {transformSync}=require('esbuild')
const root='/Users/xiaomei/Documents/projects/dataease'
const baseline=JSON.parse(fs.readFileSync(path.join(root,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-baseline-r001.json'),'utf8'))
const results=[]
for (const file of baseline.files) {
 const absolute=path.join(root,file.path)
 if(!fs.existsSync(absolute))continue
 const source=fs.readFileSync(absolute,'utf8')
 const sha256=createHash('sha256').update(source).digest('hex')
 if(sha256===file.sha256)continue
 try {
  if(file.path.endsWith('.vue')) {
   const parsed=parse(source,{filename:absolute})
   if(parsed.errors.length)throw parsed.errors[0]
   const compiled=compileScript(parsed.descriptor,{id:'s049-syntax',fs:{fileExists:fs.existsSync,readFile:p=>fs.readFileSync(p,'utf8')}})
   transformSync(compiled.content,{loader:'ts',sourcefile:absolute})
  } else transformSync(source,{loader:'ts',sourcefile:absolute})
  results.push({path:file.path,sha256,status:'syntax_pass'})
 } catch(error) {results.push({path:file.path,sha256,status:'syntax_failed',error:String(error.message)})}
}
console.log(JSON.stringify({layer:'SFC compileScript and TS esbuild syntax only',results},null,2))
if(results.some(x=>x.status!=='syntax_pass'))process.exitCode=1
