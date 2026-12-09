import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
const require=createRequire('/Users/xiaomei/Documents/projects/dataease/core/core-frontend/package.json')
const {parse}=require('@babel/parser')
const root='/Users/xiaomei/Documents/projects/dataease'
const files=['tests/filter-copy-mvp-maps/check.mjs','tests/filter-copy-mvp-paste/check.mjs','tests/filter-copy-query-observation-component/check.mjs','tests/filter-copy-query-reference/query-text-single-select-value-state.test.ts','tests/g2-render-ownership/component-check.mjs']
const clean=x=>Array.isArray(x)?x.map(clean):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([k])=>!['start','end','loc','extra','leadingComments','trailingComments','innerComments'].includes(k)).map(([k,v])=>[k,clean(v)])):x
function assertions(s){let results=new Map();const walk=n=>{if(!n||typeof n!=='object')return;if(n.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&n.callee.object?.name==='assert'){let key=JSON.stringify(clean(n));results.set(key,(results.get(key)||0)+1)}for(const v of Object.values(n)){if(Array.isArray(v))for(const x of v)walk(x);else if(v&&typeof v==='object')walk(v)}};walk(parse(s,{sourceType:'module',plugins:['typescript'],allowAwaitOutsideFunction:true}));return results}
const results=files.map(f=>{let p='core/core-frontend/'+f;let before=assertions(execFileSync('git',['show',`HEAD:${p}`],{cwd:root,encoding:'utf8'}));let after=assertions(readFileSync(root+'/'+p,'utf8'));let missing=[...before].filter(([k,v])=>(after.get(k)||0)<v);return{path:p,before:[...before.values()].reduce((a,b)=>a+b,0),after:[...after.values()].reduce((a,b)=>a+b,0),missing_count:missing.length}})
console.log(JSON.stringify({comparison:'HEAD immutable tracked source to actual candidate; assert.* AST multiset; custom g2 checks manually inspected diff',results}));if(results.some(x=>x.missing_count))process.exitCode=1
