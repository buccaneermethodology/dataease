import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
const tree=process.argv[2]
const require=createRequire(path.join(tree,'core/core-frontend/package.json'))
const {parse:parseSfc}=require('@vue/compiler-sfc')
const {parse:parseAst}=require('@babel/parser')
const relative='core/core-frontend/src/views/chart/components/views/index.vue'
const file=path.join(tree,relative),raw=await readFile(file,'utf8')
const setup=parseSfc(raw).descriptor.scriptSetup
const ast=parseAst(setup.content,{sourceType:'module',plugins:['typescript']})
const walk=(node,visit)=>{
 if(!node||typeof node!=='object')return
 visit(node)
 for(const [key,value] of Object.entries(node)){
  if(['loc','start','end','extra'].includes(key))continue
  if(Array.isArray(value))for(const child of value)walk(child,visit)
  else if(value&&typeof value==='object')walk(value,visit)
 }
}
const candidates=[]
walk(ast,node=>{
 if(node.type!=='IfStatement')return
 const identityFields=new Set()
 walk(node.test,part=>{
  if(part.type==='BinaryExpression'&&part.operator==='!=='&&
   part.left?.type==='MemberExpression'&&part.left.object.name==='response'&&
   part.right?.type==='MemberExpression'&&part.right.object.name==='wireRequest'&&
   part.left.property.name===part.right.property.name)
   identityFields.add(part.left.property.name)
 })
 let refusal=false
 walk(node.consequent,part=>{if(part.type==='StringLiteral'&&part.value==='paste_response_invalid')refusal=true})
 if(['id','type','render'].every(field=>identityFields.has(field))&&refusal)candidates.push(node)
})
assert.equal(candidates.length,1,'IDENTITY_GUARD_MUTANT_MAPPING_NOT_OBSERVED')
const guard=candidates[0],offset=setup.loc.start.offset
const mutated=raw.slice(0,offset+guard.test.start)+'false'+raw.slice(offset+guard.test.end)
const sha=value=>createHash('sha256').update(value).digest('hex')
await writeFile(file,mutated)
console.log(JSON.stringify({kind:'test_only_semantic_guard_omission',path:relative,
 source_before_sha256:sha(raw),source_after_sha256:sha(mutated),
 mutation:'AST识别三个response/wireRequest身份比较且含真实拒绝分支，仅将该guard条件改为false',
 statement_type:guard.type,test_start:guard.test.start,test_end:guard.test.end}))
