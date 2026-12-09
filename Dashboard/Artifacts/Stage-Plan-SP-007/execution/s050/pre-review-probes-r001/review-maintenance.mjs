import {validateInventory} from './replay-tree/core/core-frontend/tests/quality/run.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const inventory=JSON.parse(readFileSync(new URL('./replay-tree/core/core-frontend/tests/quality/inventory-r001.json',import.meta.url)))
const versions={}
for(const version of ['s048-v1','s049-v1']){
 const entries=validateInventory(inventory,{version})
 const selected=[...entries.slice(0,56).filter(e=>['unit','component','types'].includes(e.group)),...inventory.maintenance_entries,...entries.slice(56).filter(e=>['unit','component','types'].includes(e.group))]
 versions[version]={validated:true,source_entries:entries.length,selected_count:selected.length,paths:selected.map(e=>e.path),execution_limits:entries.filter(e=>e.execution_limits).map(e=>({path:e.path,execution_limits:e.execution_limits}))}
}
writeFileSync(new URL('./maintenance-baseline.json',import.meta.url),JSON.stringify({versions},null,2)+'\n')
console.log(JSON.stringify(Object.fromEntries(Object.entries(versions).map(([version,result])=>[version,{count:result.selected_count,limited_entries:result.execution_limits}]))))
