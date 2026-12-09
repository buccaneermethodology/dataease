import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import path from 'node:path'
const outputRoot = path.dirname(fileURLToPath(import.meta.url))
const unpack = JSON.parse(await readFile(path.join(outputRoot, 'independent-unpack-r001.json')))
const manifest = JSON.parse(await readFile(path.join(outputRoot, 'replay-manifest-r001.json')))
const frontend = path.join(unpack.tree, 'core/core-frontend')
const { executeEntry } = await import(pathToFileURL(path.join(frontend, 'tests/quality/run.mjs')))
const inventory = JSON.parse(await readFile(path.join(frontend, 'tests/quality/inventory-r001.json')))
const mode = process.argv[2]
assert.ok(['s049', 'c2'].includes(mode))
const entry = mode === 's049'
 ? inventory.extensions_r002[0].entries[0]
 : inventory.entries.find(entry=>entry.path==='tests/c2-refresh-disposal/check.mjs')
const output = path.join(outputRoot, mode === 's049' ? 'full-733-r001' : 'c2-original-limits-r001')
await mkdir(output)
const sha = value=>createHash('sha256').update(value).digest('hex')
const before=[]
for (const ref of manifest.files) {
 const actual=sha(await readFile(path.join(unpack.tree,ref.path)))
 assert.equal(actual,ref.sha256,'PRE_RUN_SOURCE_DRIFT:'+ref.path)
 before.push({path:ref.path,sha256:actual,matched:true})
}
const started_at=new Date().toISOString(), start=performance.now()
const result=executeEntry(entry,frontend)
const elapsed_seconds=(performance.now()-start)/1000
await writeFile(path.join(output,'stdout'),result.stdout)
await writeFile(path.join(output,'stderr'),result.stderr)
const after=[]
for (const ref of manifest.files) {
 const actual=sha(await readFile(path.join(unpack.tree,ref.path)))
 after.push({path:ref.path,sha256:ref.sha256,actual_sha256:actual,matched:actual===ref.sha256})
}
const report={schema_version:'s049_frozen_entry_measurement_v1',archive_sha256:manifest.archive.sha256,
 mode,started_at,finished_at:new Date().toISOString(),elapsed_seconds,
 ...Object.fromEntries(Object.entries(result).filter(([key])=>!['stdout','stderr'].includes(key))),
 cwd:frontend,source_root:unpack.tree,stdout_bytes:Buffer.byteLength(result.stdout),stderr_bytes:Buffer.byteLength(result.stderr),
 stdout_sha256:sha(result.stdout),stderr_sha256:sha(result.stderr),source_before:before,source_after:after,
 source_stable:after.every(ref=>ref.matched)}
await writeFile(path.join(output,'command.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({...report,source_before:undefined,source_after:undefined}))
assert.equal(report.source_stable,true,'POST_RUN_SOURCE_DRIFT')
