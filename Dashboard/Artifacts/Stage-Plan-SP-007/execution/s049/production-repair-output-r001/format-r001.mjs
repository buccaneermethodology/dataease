import prettier from '/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/prettier/index.js'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const root='/Users/xiaomei/Documents/projects/dataease'
const files=['core/core-frontend/src/custom-component/filter-copy/query-single-select-session.ts','core/core-frontend/src/custom-component/filter-copy/mvp-filter-paste-coordinator.ts']
const directory=fs.mkdtempSync('/private/tmp/s049-repair-format-')
const results=[]
for(let i=0;i<files.length;i++){
 const absolute=root+'/'+files[i],source=fs.readFileSync(absolute,'utf8')
 const options=await prettier.resolveConfig(absolute)
 const formatted=await prettier.format(source,{...options,filepath:absolute})
 const target=directory+'/'+i+'.txt'
 fs.writeFileSync(target,formatted)
 results.push({path:files[i],input_sha256:createHash('sha256').update(source).digest('hex'),candidate:target})
}
fs.writeFileSync(root+'/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-repair-output-r001/format-input-r001.json',JSON.stringify(results,null,2)+'\n')
console.log(JSON.stringify({directory,files:results.length,finished:true}))
