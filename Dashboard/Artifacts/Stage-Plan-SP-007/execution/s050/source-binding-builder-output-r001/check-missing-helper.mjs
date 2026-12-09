import assert from 'node:assert/strict'
import { readFile, mkdir, readdir, rename, rm } from 'node:fs/promises'
import os from 'node:os'
import { syncBuiltinESMExports } from 'node:module'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
const out = path.dirname(fileURLToPath(import.meta.url))
const tree = path.join(out, 'cleanup-tree')
const temporaryParent = path.join(out, 'cleanup-tmp')
await mkdir(temporaryParent, { recursive: true })
const folder = path.join(tree, 'core/core-frontend/tests/quality/s049-paste-reliability')
const modulePath = path.join(folder, 'check-s048-source-binding.mjs')
const helper = path.join(folder, 's048-source-binding.mjs')
const backup = helper + '.backup'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const tested = { path: path.relative(tree, modulePath), sha256: sha(await readFile(modulePath)) }
const nativeTmpdir = os.tmpdir
let error
let after
const before = await readdir(temporaryParent)
try {
  os.tmpdir = () => temporaryParent
  syncBuiltinESMExports()
  const { runS048SourceBindingControls } = await import(pathToFileURL(modulePath))
  await rename(helper, backup)
  try { await runS048SourceBindingControls(tree) } catch (caught) { error = caught }
  after = await readdir(temporaryParent)
  assert.equal(error?.code, 'ENOENT', 'MISSING_HELPER_ORIGINAL_ENOENT')
  assert.deepEqual(after, before, 'MISSING_HELPER_ZERO_RESIDUE')
  console.log(JSON.stringify({ id: 'S050-PR3-N02', tested_controller: tested, trigger: 'actual maintained helper missing during persistentFiles read', error_code: error.code, error_message: error.message, before, after, new_control_directories: 0, cleanup: true, boundary: 'only builtin tmpdir parent relocated; controller actual bytes unchanged' }))
} finally {
  os.tmpdir = nativeTmpdir
  syncBuiltinESMExports()
  await rename(backup, helper)
  await rm(tree, { recursive: true, force: true })
  await rm(temporaryParent, { recursive: true, force: true })
}
