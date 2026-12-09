import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir,copyFile,rm} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath,pathToFileURL} from 'node:url'
import path from 'node:path'
const out=path.dirname(fileURLToPath(import.meta.url))
const sourceRoot=path.join(out,'replay-tree')
const copyRoot=path.join(out,'short-replay-tree')
const groupPath='Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-output-r001/replay-additions.json'
const additions=JSON.parse(await readFile(path.join(sourceRoot,groupPath)))
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(sha(JSON.stringify(canonical(additions.group))),additions.group_digest.sha256)
const helper='core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs'
const record='core/core-frontend/tests/quality/s049-paste-reliability/s048-source-evolution-r001.json'
const registry=JSON.parse(await readFile(path.join(sourceRoot,record)))
const parent={source:{path:registry.source_path,sha256:registry.old_sha256},readback:{path:registry.parent_readback.path,sha256:registry.parent_readback.sha256}}
Object.freeze(parent.source);Object.freeze(parent.readback);Object.freeze(parent)
const paths=[...additions.group.files.map(r=>r.path),helper,registry.source_path]
for(const name of new Set(paths)){const dest=path.join(copyRoot,name);await mkdir(path.dirname(dest),{recursive:true});await copyFile(path.join(sourceRoot,name),dest)}
const results=[]
for(const root of [sourceRoot,copyRoot]){
 for(const ref of additions.group.files)assert.equal(sha(await readFile(path.join(root,ref.path))),ref.sha256,ref.path)
 const fn=(await import(pathToFileURL(path.join(root,helper)))).resolveS048SourceBinding
 const binding=await fn(root,parent);assert.equal(binding.source.sha256,registry.new_sha256);assert.equal(binding.identity.exact_one_line,true)
 assert.equal(parent.source.sha256,registry.old_sha256)
 for(const ref of binding.source_refs)assert.equal(sha(await readFile(path.join(root,ref.path))),ref.sha256)
 results.push({root,version:binding.identity.version,source_refs:binding.source_refs.length,parent_unchanged:true,actual_refs_match:true})
}
await writeFile(path.join(out,'replay-group-result.json'),JSON.stringify({group_sha256:additions.group_digest.sha256,group_files:additions.group.files.length,results},null,2)+'\n')
console.log(JSON.stringify({group_files:additions.group.files.length,roots:results.length,actual_refs_match:true}))
