import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const repo='/Users/xiaomei/Documents/projects/dataease'
const require=createRequire(repo+'/core/core-frontend/package.json')
const {parse}=require('@babel/parser')
const output=repo+'/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s047/builder-output'
const records=[...JSON.parse(readFileSync(repo+'/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s047/baseline.json')).files,...JSON.parse(readFileSync(repo+'/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s047/baseline-extra-r003.json')).files]
const normalize=x=>Array.isArray(x)?x.map(normalize):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([key])=>!['start','end','loc','extra','leadingComments','trailingComments','innerComments'].includes(key)).map(([key,value])=>[key,normalize(value)])):x
const collect=text=>{
 const found=[]
 const walk=x=>{if(!x||typeof x!=='object')return;if(x.type==='CallExpression'&&x.callee?.type==='MemberExpression'&&x.callee.object.name==='assert')found.push(JSON.stringify(normalize(x)));for(const value of Object.values(x))if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')walk(value)}
 walk(parse(text,{sourceType:'module',plugins:['typescript']}));return found
}
const result=[]
for(const item of records.filter(x=>!x.path.endsWith('.json'))) {
 const before=collect(readFileSync(repo+'/'+item.backup,'utf8')),after=collect(readFileSync(repo+'/'+item.path,'utf8'))
 const counts=new Map();for(const value of after)counts.set(value,(counts.get(value)||0)+1)
 for(const value of before){assert.ok(counts.get(value)>0,`original assertion lost: ${item.path} ${value}`);counts.set(value,counts.get(value)-1)}
 result.push({path:item.path,original_assert_calls:before.length,current_assert_calls:after.length,original_assert_ast_multiset_preserved:true})
}
writeFileSync(output+'/assertion-preservation.json',JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(result))
