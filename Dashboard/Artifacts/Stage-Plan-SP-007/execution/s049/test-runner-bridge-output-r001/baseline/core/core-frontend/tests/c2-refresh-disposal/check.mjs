import assert from 'node:assert/strict'
import { readFile, mkdtemp, mkdir, symlink, rm } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const frontend = fileURLToPath(new URL('../../', import.meta.url))
const repo = path.resolve(frontend, '../..')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const argv = process.argv.slice(2)
let version = 's049-v1'
if (argv.length) {
  assert.equal(argv.length, 2, 'C2_UNKNOWN_OR_MISSING_OPTION')
  assert.equal(argv[0], '--version', 'C2_UNKNOWN_OPTION')
  version = argv[1]
}
assert.ok(['s049-v1', 'historical-r003'].includes(version), 'C2_UNKNOWN_VERSION')
let temporary
try {
  let entry = path.join(frontend, 'tests/quality/s049-paste-reliability/c2-current.mjs')
  let cwd = frontend
  let historicalBinding
  if (version === 'historical-r003') {
    const base = 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048/builder-repair-r001'
    const archive = path.join(repo, base, 'candidate-r002.tar.gz')
    const manifest = path.join(repo, base, 'candidate-package-r002.json')
    assert.equal(
      sha(await readFile(archive)),
      '2209f742d2b711d533483935e84e52d4813aba877fbe96c6c9a9d9f824e9629d',
      'C2_HISTORICAL_ARCHIVE_DRIFT'
    )
    assert.equal(
      sha(await readFile(manifest)),
      '2a8de7d7f0b4ccbe353ad7ed4b15a49e4f27861ec57f27f9ba1eb1cd9316d8af',
      'C2_HISTORICAL_MANIFEST_DRIFT'
    )
    temporary = await mkdtemp(path.join(tmpdir(), 'c2-historical-r003-'))
    const extract = spawnSync(
      'python3',
      [
        '-c',
        [
          'import hashlib,json,pathlib,sys,tarfile',
          'archive,manifest,dest=map(pathlib.Path,sys.argv[1:])',
          'records={row["path"]:row for row in json.loads(manifest.read_text())["files"]}',
          'with tarfile.open(archive,"r:gz") as package:',
          ' for member in package.getmembers():',
          '  name=pathlib.PurePosixPath(member.name)',
          '  if member.name not in records or not member.isfile() or name.is_absolute() or ".." in name.parts: raise RuntimeError("UNSAFE_HISTORICAL_MEMBER:"+member.name)',
          '  raw=package.extractfile(member).read()',
          '  if hashlib.sha256(raw).hexdigest()!=records[member.name]["sha256"]: raise RuntimeError("HISTORICAL_SOURCE_DRIFT:"+member.name)',
          '  target=dest.joinpath(*name.parts)',
          '  target.parent.mkdir(parents=True,exist_ok=True)',
          '  target.write_bytes(raw)',
          'for name in records:',
          ' if not dest.joinpath(name).is_file(): raise RuntimeError("HISTORICAL_SOURCE_MISSING:"+name)'
        ].join('\n'),
        archive,
        manifest,
        temporary
      ],
      { encoding: 'utf8', timeout: 120000 }
    )
    if (extract.error || extract.status !== 0)
      throw Error('C2_HISTORICAL_EXTRACT:' + (extract.error?.message || extract.stderr))
    cwd = path.join(temporary, 'core/core-frontend')
    await mkdir(cwd, { recursive: true })
    await symlink(path.join(frontend, 'node_modules'), path.join(cwd, 'node_modules'), 'dir')
    entry = path.join(cwd, 'tests/c2-refresh-disposal/check.mjs')
    historicalBinding = {
      archive_sha256: sha(await readFile(archive)),
      runner_sha256: sha(await readFile(entry)),
      sources: 'frozen S048 candidate-r002 archive',
      dependency_source: 'explicit preinstalled frontend/node_modules'
    }
  }
  const child = spawnSync(process.execPath, [entry], {
    cwd,
    encoding: 'utf8',
    timeout: 120000,
    maxBuffer: 32 * 1024 * 1024
  })
  if (child.stderr) process.stderr.write(child.stderr)
  if (child.error || child.signal || child.status === null)
    throw Error(`C2_CHILD_EXECUTION:${child.error?.message || child.signal || 'NO_STATUS'}`)
  let report
  try {
    report = JSON.parse(child.stdout)
  } catch {
    throw Error('C2_CHILD_INVALID_REPORT:' + child.stdout)
  }
  if (version === 's049-v1') {
    assert.equal(report.mapping_count, 50, 'C2_CURRENT_MAPPING_COUNT')
    assert.equal(report.trace_count, 86, 'C2_CURRENT_TRACE_COUNT')
  }
  console.log(
    JSON.stringify(
      {
        ...report,
        contract_version: version,
        original_case_count: 50,
        current_trace_count: version === 's049-v1' ? 86 : null,
        historical_binding: historicalBinding || null
      },
      null,
      2
    )
  )
  process.exitCode = child.status
} catch (error) {
  console.error(error)
  process.exitCode = 2
} finally {
  if (temporary) await rm(temporary, { recursive: true, force: true })
}
