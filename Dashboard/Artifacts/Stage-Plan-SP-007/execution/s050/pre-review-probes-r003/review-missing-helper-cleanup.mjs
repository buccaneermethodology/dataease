import assert from 'node:assert/strict'
import {mkdir,readdir,rename,rm,writeFile} from 'node:fs/promises'
import {pathToFileURL,fileURLToPath} from 'node:url'
import path from 'node:path'
const out=path.dirname(fileURLToPath(import.meta.url));const root=path.join(out,'replay-tree');const base=path.join(out,'failure-tmp')
await mkdir(base,{recursive:true})
const folder=path.join(root,'core/core-frontend/tests/quality/s049-paste-reliability')
const helper=path.join(folder,'s048-source-binding.mjs');const backup=helper+'.cleanup-probe-backup'
const {runS048SourceBindingControls}=await import(pathToFileURL(path.join(folder,'check-s048-source-binding-cleanup-probe.mjs')))
const before=await readdir(base);let error;let after
await rename(helper,backup)
try{
 try{await runS048SourceBindingControls(root)}catch(caught){error=caught}
 after=await readdir(base)
 assert.equal(error.code,'ENOENT','EXPECTED_MISSING_ACTUAL_HELPER')
 assert.equal(after.length-before.length,1,'TEMP_CREATED_BEFORE_UNPROTECTED_READ')
 await writeFile(path.join(out,'missing-helper-cleanup-result.json'),JSON.stringify({execution_verdict:'ok',trigger:'actual maintained helper missing during persistentFiles read',error_code:error.code,created_but_unremoved_control_dirs:after.filter(n=>!before.includes(n)),observed_temp_leak:true,location_boundary:'only tmpdir parent relocated in reviewer copy',reviewer_cleanup_completed:true},null,2)+'\n')
 console.log(JSON.stringify({error_code:error.code,observed_temp_leak:true,created_dirs:after.length-before.length}))
}finally{
 await rename(backup,helper)
 for(const name of after||[])if(!before.includes(name))await rm(path.join(base,name),{recursive:true,force:true})
}
