import prettier from '/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/prettier/index.js'
import fs from 'node:fs'
const items=JSON.parse(fs.readFileSync('/private/tmp/s049-format-plan.json','utf8'))
for (let i=0;i<items.length;i++) {
 const item=items[i],source=fs.readFileSync(item.path,'utf8')
 const options=await prettier.resolveConfig(item.path)
 const formatted=await prettier.format(source,{...options,filepath:item.path})
 fs.writeFileSync('/private/tmp/s049-formatted-'+i,formatted)
}
