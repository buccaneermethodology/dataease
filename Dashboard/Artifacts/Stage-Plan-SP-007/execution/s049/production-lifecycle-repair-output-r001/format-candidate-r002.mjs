import fs from 'node:fs/promises'
import path from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const root='/Users/xiaomei/Documents/projects/dataease'
const output=path.dirname(new URL(import.meta.url).pathname)
const require=createRequire(root+'/core/core-frontend/package.json')
const prettier=require('prettier')
const sha=x=>createHash('sha256').update(x).digest('hex')
const baseline=JSON.parse(await fs.readFile(output+'/baseline-bindings.json','utf8'))
const unchanged='core/core-frontend/src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts'
const records=[]
for(const {path:relative} of baseline.sources){
 if(relative===unchanged)continue
 const file=root+'/'+relative
 const before=await fs.readFile(file,'utf8')
 const config=await prettier.resolveConfig(file)
 const after=await prettier.format(before,{...config,filepath:file})
 const temporary=output+'/format-'+path.basename(file)+'-'+process.pid+'.tmp'
 await fs.writeFile(temporary,after,{flag:'wx'})
 if(sha(await fs.readFile(file))!==sha(before))throw Error('source changed '+relative)
 await fs.writeFile(file,await fs.readFile(temporary))
 await fs.unlink(temporary)
 records.push({path:relative,input_sha256:sha(before),output_sha256:sha(after),changed:before!==after})
}
await fs.writeFile(output+'/format-bindings-r002.json',JSON.stringify({completed_at:new Date().toISOString(),records},null,2)+'\n')
console.log(JSON.stringify(records))
