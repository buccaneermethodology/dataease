import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../..')
const plan = join(repo, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-frontend-recovery-plan-r002')
const designPath = join(plan, 'resolved-r002/completion-contract.json')
const designSha = 'b3d6898849e9e1b29b17f08f1404a0973d4eae8fadcd19bc51237c2267ec64a5'
const manifestSha = '8538737517491904d503650ea201adcbf970d5871755fd04b4658224d3750742'
const recoveryPath = join(repo, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-private-recovery-r002/completion-contract.json')
const recoverySha = '2f1ab2f23a528ce2e9867d4ec8693f8ad8524cb44955f7f51e45af1ae202f924'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const fail = code => { throw new Error(`S052_FI_${code}`) }
const canonical = value => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`
  return JSON.stringify(value)
}

function regular(path, mode) {
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.isSymbolicLink() || (mode !== undefined && (stat.mode & 0o777) !== mode)) fail('REGULAR_FILE_REQUIRED')
  return stat
}

function hashedJson(path, digest) {
  regular(path)
  const bytes = readFileSync(path)
  if (sha(bytes) !== digest) fail('BOUND_INPUT_DRIFT')
  return JSON.parse(bytes.toString('utf8'))
}

function refPath(ref) { return isAbsolute(ref.path) ? ref.path : resolve(repo, ref.path) }
function verifyRef(ref) {
  const path = refPath(ref)
  regular(path)
  const bytes = readFileSync(path)
  if (sha(bytes) !== ref.sha256 || (ref.bytes !== undefined && bytes.length !== ref.bytes)) fail('SOURCE_OR_TOOL_DRIFT')
}

// 冻结common.ts原8项；仍由原Vite mergeConfig追加139项，不在此解析依赖。
export function expectedOptimizerIncludes(contract) {
  const optimizer = contract.vite_configuration.generated_wrapper.config.optimizeDeps
  if (optimizer?.noDiscovery !== true || !Array.isArray(optimizer.include) || optimizer.include.length !== 139 || optimizer.include.some(item => typeof item !== 'string' || !item)) fail('OPTIMIZER_POLICY_INVALID')
  return ['vue', 'vue-router', 'vue-types', 'element-plus-secondary/es/components/**/style/css', 'element-plus-secondary/es/locale/lang/zh-cn', 'element-plus-secondary/es/locale/lang/en', '@vueuse/core', 'axios', ...optimizer.include]
}

export function loadDesign() {
  const contract = hashedJson(designPath, designSha)
  const manifestPath = refPath(contract.input_manifest_ref)
  if (contract.input_manifest_ref.sha256 !== manifestSha) fail('MANIFEST_BINDING_INVALID')
  const manifest = hashedJson(manifestPath, manifestSha)
  const recovery = manifest.optimizer_recovery
  const includes = expectedOptimizerIncludes(contract)
  if (recovery?.count !== 139 || !Array.isArray(recovery.observed_ids) || new Set(recovery.observed_ids).size !== 139 || canonical(includes.slice(8)) !== canonical(recovery.observed_ids)) fail('OPTIMIZER_MANIFEST_MISMATCH')
  const metadata = hashedJson(refPath(recovery.metadata_ref), recovery.metadata_ref.sha256)
  if (!metadata.optimized || typeof metadata.optimized !== 'object' || Array.isArray(metadata.optimized) || canonical(Object.keys(metadata.optimized).sort()) !== canonical(recovery.observed_ids)) fail('OPTIMIZER_METADATA_MISMATCH')
  return { contract, manifest, manifestPath }
}

function packageSnapshot(source) {
  const entries = []
  const scopes = []
  for (const outer of readdirSync(source).sort()) {
    if (outer.startsWith('.')) continue
    const outerPath = join(source, outer)
    const stat = lstatSync(outerPath)
    if (!stat.isDirectory() || stat.isSymbolicLink()) fail('PACKAGE_ENTRY_INVALID')
    if (outer.startsWith('@')) scopes.push(outer)
    for (const entry of outer.startsWith('@') ? readdirSync(outerPath).sort().map(name => `${outer}/${name}`) : [outer]) {
      if (entry.split('/').some(part => part.startsWith('.'))) fail('HIDDEN_PACKAGE_ENTRY')
      const path = join(source, entry)
      if (!lstatSync(path).isDirectory() || lstatSync(path).isSymbolicLink() || realpathSync(path) !== path) fail('PACKAGE_ENTRY_INVALID')
      regular(join(path, 'package.json'))
      entries.push({ entry, realpath: path, package_json_sha256: sha(readFileSync(join(path, 'package.json'))) })
    }
  }
  return { entries, scopes }
}

// 只读。普通 import 不调用它，也不创建 phase、缓存或链接。
export function verifyInputs() {
  const setup = loadDesign()
  const { contract, manifest } = setup
  if (manifest.frontend_source_files.length !== 2411 || manifest.direct_installed_dependencies.length !== 137) fail('INPUT_DENOMINATOR_DRIFT')
  const sourceRoot = join(repo, 'core/core-frontend')
  const seen = new Set()
  for (const item of manifest.frontend_source_files) {
    const rel = item.private_relative_path
    if (typeof rel !== 'string' || isAbsolute(rel) || rel.split(/[\\/]/).includes('..') || seen.has(rel) || resolve(sourceRoot, rel) !== refPath(item)) fail('SOURCE_WHITELIST_INVALID')
    seen.add(rel)
    if (realpathSync(refPath(item)) !== refPath(item)) fail('SOURCE_SYMLINK_PATH')
    verifyRef(item)
  }
  const current = new Set([...seen].filter(path => !path.includes('/')))
  const visit = (path, rel) => {
    for (const name of readdirSync(path).sort()) {
      const entry = join(path, name)
      const stat = lstatSync(entry)
      if (stat.isSymbolicLink()) fail('SOURCE_SYMLINK_PATH')
      const child = `${rel}/${name}`
      if (stat.isDirectory()) visit(entry, child)
      else if (stat.isFile()) current.add(child)
      else fail('SOURCE_SPECIAL_FILE')
    }
  }
  for (const directory of ['src', 'public', 'config', 'types']) visit(join(sourceRoot, directory), directory)
  if (canonical([...current].sort()) !== canonical([...seen].sort())) fail('SOURCE_INVENTORY_DRIFT')
  for (const item of manifest.direct_installed_dependencies) verifyRef({ path: item.package_json, sha256: item.sha256 })
  for (const key of ['tool_and_plugin_refs', 'semantic_source_refs', 'cold_prepare_reuse_refs', 'selected_mature_source_refs']) {
    for (const item of manifest[key]) verifyRef(item)
  }
  verifyRef(contract.current_private_readiness_ref)
  verifyRef(contract.original_pre_review_ref)
  for (const item of contract.selection_assessment_refs) verifyRef(item)
  const source = contract.dependency_reuse.node_modules_link.package_entry_links.source_root
  const snapshot = packageSnapshot(source)
  if (snapshot.entries.length !== 1127 || snapshot.scopes.length !== 46 || sha(Buffer.from(canonical(snapshot.entries))) !== manifest.dependency_package_topology_canonical_sha256 || canonical(snapshot.entries) !== canonical(manifest.dependency_package_entries) || canonical(snapshot.scopes) !== canonical(manifest.dependency_private_scope_directories)) fail('PACKAGE_TOPOLOGY_DRIFT')
  return { ...setup, snapshot }
}

function directory(path) {
  const stat = lstatSync(path)
  if (!stat.isDirectory() || stat.isSymbolicLink() || realpathSync(path) !== path || (stat.mode & 0o777) !== 0o700) fail('PRIVATE_DIRECTORY_REQUIRED')
}

function makeDirs(path, phase) {
  if (path !== phase && !path.startsWith(phase + sep)) fail('WRITE_OUTSIDE_PHASE')
  if (existsSync(path)) { directory(path); return }
  if (path !== phase) makeDirs(dirname(path), phase)
  mkdirSync(path, { mode: 0o700 })
}

export function writePrivateOnce(path, value) {
  directory(dirname(path))
  writeFileSync(path, typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
}

function wrapperSource(contract) {
  const cfg = contract.vite_configuration.generated_wrapper.config
  return `import { defineConfig, mergeConfig } from 'vite'\nimport common from './common'\nimport dev from './dev'\nimport pages from './pages'\nimport viteStylelint from 'vite-plugin-stylelint'\n\nconst config = mergeConfig(common, mergeConfig(dev, pages))\nconst matches = config.plugins.filter(plugin => plugin?.name === 'vite:stylelint')\nif (matches.length !== 1) throw new Error('S052_FI_STYLELINT_PLUGIN_IDENTITY')\nconfig.plugins = config.plugins.map(plugin => plugin?.name === 'vite:stylelint'\n  ? viteStylelint({ cache: true, cacheLocation: ${JSON.stringify(join(contract.paths.cache, 'stylelint/.stylelintcache'))}, fix: false })\n  : plugin)\nexport default defineConfig(mergeConfig(config, ${JSON.stringify(cfg, null, 2)}))\n`
}

// 只派生非秘密 controls；后端配置/DB/凭据仍由原 prepare-owned-config 独立准备。
function backendControls(contract) {
  const previous = hashedJson(recoveryPath, recoverySha)
  const originalPolicy = hashedJson(refPath(previous.base_contract_ref), previous.base_contract_ref.sha256)
  const policy = structuredClone(originalPolicy)
  const oldRoot = previous.bound_private_root
  const newRoot = contract.paths.backend_root
  const reroot = value => typeof value === 'string' ? value.split(oldRoot).join(newRoot) : Array.isArray(value) ? value.map(reroot) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, reroot(item)])) : value
  // 只改当前运行字段；历史证据引用和原冻结说明不误 reroot。
  policy.planned_private_paths = reroot(policy.planned_private_paths)
  policy.config_key_map = policy.config_key_map.map(item => ({ ...item, planned_value_or_policy: reroot(item.planned_value_or_policy) }))
  if (policy.config_key_map.length !== 28) fail('BACKEND_POLICY_DENOMINATOR')
  const controls = contract.backend_preparation.nonsecret_controls
  const policyBytes = JSON.stringify(policy, null, 2) + '\n'
  const binding = {
    schema_version: 's052_frontend_identity_backend_binding_v1',
    source_recovery_ref: { path: recoveryPath, sha256: recoverySha },
    base_contract_ref: { path: controls.policy, sha256: sha(Buffer.from(policyBytes)) },
    ...Object.fromEntries(['bound_jar_candidate', 'bound_java', 'bound_node', 'bound_playwright_cli'].map(key => [key, previous[key]])),
    bound_port: contract.vite_configuration.ports.backend,
    bound_private_root: newRoot,
    root_must_not_exist: true,
    startup_command: contract.backend_preparation.startup_command,
    cwd: contract.standard_runner.webServer.cwd,
    webServer: contract.standard_runner.webServer,
    binding_input_policy: { path: controls.binding, required_env_names: ['S052_PRIVATE_BINDING_PATH', 'S052_PRIVATE_BINDING_SHA256'] }
  }
  return { policyBytes, binding }
}

export function prepareOwnedFrontend() {
  process.umask(0o077)
  const { contract, manifest, snapshot, manifestPath } = verifyInputs()
  const P = contract.paths.phase_root
  const F = contract.paths.frontend_root
  if (existsSync(P)) fail('PHASE_MUST_BE_NEW')
  for (let path = dirname(P); path !== dirname(path); path = dirname(path)) {
    if (existsSync(path) && lstatSync(path).isSymbolicLink()) fail('SYMLINK_PARENT')
  }
  const controls = backendControls(contract)
  const wrapper = wrapperSource(contract)
  for (const path of [P, F, contract.paths.cache, join(P, 'control'), contract.paths.envDir, contract.paths.home, contract.paths.tmp, contract.paths.evidence, join(P, 'auth-state'), join(F, 'node_modules/.vite-temp'), join(F, 'node_modules/.cache'), join(contract.paths.cache, 'stylelint')]) makeDirs(path, P)
  const copied = []
  for (const item of manifest.frontend_source_files) {
    const destination = join(F, item.private_relative_path)
    makeDirs(dirname(destination), P)
    let bytes = readFileSync(refPath(item))
    if (item.path === contract.private_dev_delta.source) {
      if (sha(bytes) !== contract.private_dev_delta.before_sha256) fail('DEV_BEFORE_DRIFT')
      writePrivateOnce(join(P, 'control/dev.before.ts'), bytes)
      let source = bytes.toString('utf8')
      for (const replacement of contract.private_dev_delta.replace_exact) {
        if (source.split(replacement.old).length - 1 !== replacement.occurrences) fail('DEV_REPLACEMENT_COUNT')
        source = source.split(replacement.old).join(replacement.new)
      }
      bytes = Buffer.from(source)
      if (sha(bytes) !== contract.private_dev_delta.after_sha256) fail('DEV_AFTER_DRIFT')
      writePrivateOnce(join(P, 'control/dev.delta.json'), contract.private_dev_delta)
    }
    writePrivateOnce(destination, bytes)
    copied.push({ path: destination, original_sha256: item.sha256, sha256: sha(bytes), bytes: bytes.length, derived: item.path === contract.private_dev_delta.source })
  }
  for (const scope of snapshot.scopes) makeDirs(join(F, 'node_modules', scope), P)
  for (const item of snapshot.entries) symlinkSync(item.realpath, join(F, 'node_modules', item.entry), 'dir')
  writePrivateOnce(contract.vite_configuration.generated_wrapper.path, wrapper)
  const backend = contract.backend_preparation.nonsecret_controls
  writePrivateOnce(backend.policy, controls.policyBytes)
  writePrivateOnce(backend.binding, controls.binding)
  const sourceRefs = contract.implementation_files.map(path => ({ path, sha256: sha(readFileSync(path)) }))
  const binding = {
    schema_version: 's052_frontend_identity_runtime_binding_v1',
    binding_input_policy: { path: contract.standard_runner.command.env_exact.S052_FRONTEND_IDENTITY_BINDING_PATH },
    design_ref: { path: designPath, sha256: designSha },
    manifest_ref: { path: manifestPath, sha256: manifestSha },
    source_refs: sourceRefs,
    copied_sources: copied,
    wrapper: { path: contract.vite_configuration.generated_wrapper.path, sha256: sha(Buffer.from(wrapper)) },
    backend_binding: { path: backend.binding, sha256: sha(readFileSync(backend.binding)) },
    dependency_topology_sha256: manifest.dependency_package_topology_canonical_sha256,
    preparation_scope: 'private frontend and non-secret controls only; backend not prepared; no service/auth run',
    java_exit_gate: 'not_integrated; raw Java result Unknown'
  }
  const bindingPath = binding.binding_input_policy.path
  writePrivateOnce(bindingPath, binding)
  writePrivateOnce(join(P, 'control/frontend-preparation.json'), { schema_version: 's052_frontend_preparation_v1', sourceCount: copied.length, packageLinkCount: snapshot.entries.length, scopeDirectoryCount: snapshot.scopes.length, backendCreated: false, runtimeResults: 'not_run', binding: { path: bindingPath, sha256: sha(readFileSync(bindingPath)) } })
  verifyPrepared(binding, contract)
  return { bindingPath, bindingSha256: sha(readFileSync(bindingPath)), backendBindingPath: backend.binding, backendBindingSha256: binding.backend_binding.sha256, sourceCount: copied.length, packageLinkCount: snapshot.entries.length }
}

export function verifyPrepared(binding, contract) {
  const F = contract.paths.frontend_root
  for (const path of [contract.paths.phase_root, F, join(F, 'node_modules'), ...contract.dependency_reuse.node_modules_link.private_real_hidden_cache_dirs, contract.paths.envDir, contract.paths.evidence, join(contract.paths.phase_root, 'auth-state')]) directory(path)
  if (readdirSync(contract.paths.envDir).length) fail('EMPTY_ENV_DIR_REQUIRED')
  for (const item of binding.copied_sources) {
    const rel = relative(F, item.path)
    if (rel.startsWith('..') || isAbsolute(rel)) fail('COPY_PATH_OUTSIDE_FRONTEND')
    verifyRef(item)
    regular(item.path, 0o600)
  }
  verifyRef(binding.wrapper)
  const { manifest } = loadDesign()
  for (const scope of manifest.dependency_private_scope_directories) directory(join(F, 'node_modules', scope))
  for (const item of manifest.dependency_package_entries) {
    const destination = join(F, 'node_modules', item.entry)
    if (!lstatSync(destination).isSymbolicLink() || realpathSync(destination) !== item.realpath) fail('PACKAGE_LINK_DRIFT')
  }
}

export function loadRuntime() {
  const path = process.env.S052_FRONTEND_IDENTITY_BINDING_PATH
  const digest = process.env.S052_FRONTEND_IDENTITY_BINDING_SHA256
  if (!path || !isAbsolute(path) || !digest || !/^[a-f0-9]{64}$/.test(digest)) fail('EXPLICIT_BINDING_PATH_AND_SHA_REQUIRED')
  const { contract, manifest } = loadDesign()
  if (path !== contract.standard_runner.command.env_exact.S052_FRONTEND_IDENTITY_BINDING_PATH) fail('BINDING_PATH_MISMATCH')
  const binding = hashedJson(path, digest)
  regular(path, 0o600)
  if (binding.schema_version !== 's052_frontend_identity_runtime_binding_v1' || binding.binding_input_policy?.path !== path || binding.design_ref?.path !== designPath || binding.design_ref?.sha256 !== designSha || binding.manifest_ref?.path !== refPath(contract.input_manifest_ref) || binding.manifest_ref?.sha256 !== manifestSha || binding.dependency_topology_sha256 !== manifest.dependency_package_topology_canonical_sha256) fail('BINDING_IDENTITY_INVALID')
  if (binding.source_refs?.length !== 4 || canonical(binding.source_refs.map(item => item.path)) !== canonical(contract.implementation_files)) fail('MAINTAINED_SOURCE_SET_INVALID')
  for (const item of binding.source_refs) verifyRef(item)
  if (binding.copied_sources?.length !== manifest.frontend_source_files.length) fail('COPIED_SOURCE_SET_INVALID')
  for (let i = 0; i < manifest.frontend_source_files.length; i++) {
    const original = manifest.frontend_source_files[i]
    const copy = binding.copied_sources[i]
    const expected = original.path === contract.private_dev_delta.source ? contract.private_dev_delta.after_sha256 : original.sha256
    if (copy.path !== join(contract.paths.frontend_root, original.private_relative_path) || copy.sha256 !== expected || copy.original_sha256 !== original.sha256) fail('COPIED_SOURCE_BINDING_INVALID')
  }
  if (binding.wrapper?.path !== contract.vite_configuration.generated_wrapper.path || binding.wrapper.sha256 !== sha(Buffer.from(wrapperSource(contract)))) fail('WRAPPER_BINDING_INVALID')
  if (binding.backend_binding?.path !== contract.backend_preparation.nonsecret_controls.binding) fail('BACKEND_BINDING_PATH_INVALID')
  verifyRef(binding.backend_binding)
  return { contract, manifest, binding }
}

export function verifyRuntimeEnvironment(contract) {
  if (realpathSync(process.cwd()) !== contract.paths.frontend_root) fail('PRIVATE_CWD_REQUIRED')
  for (const [key, value] of Object.entries(contract.standard_runner.command.env_exact)) {
    if (key === 'S052_FRONTEND_IDENTITY_BINDING_SHA256') continue
    if (process.env[key] !== value) fail('RUNTIME_ENVIRONMENT_MISMATCH')
  }
  for (const key of ['NODE_OPTIONS', 'NODE_PATH', 'PW_TEST_REPORTER', 'PWTEST_WATCH', 'PW_TEST_CONNECT_WS_ENDPOINT', 'PW_TEST_REUSE_CONTEXT', 'SELENIUM_REMOTE_URL']) {
    if (Object.hasOwn(process.env, key)) fail('RUNTIME_OVERRIDE_PRESENT')
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) fail('EXPLICIT_ACTION_REQUIRED')
    if (process.argv[2] === '--check-inputs') {
      const { manifest, snapshot } = verifyInputs()
      console.log(JSON.stringify({ sourceCount: manifest.frontend_source_files.length, directDependencies: manifest.direct_installed_dependencies.length, packageEntries: snapshot.entries.length, phaseCreated: false }))
    } else if (process.argv[2] === '--prepare') console.log(JSON.stringify(prepareOwnedFrontend()))
    else fail('EXPLICIT_ACTION_REQUIRED')
  } catch {
    console.error('S052_FI_PREPARATION_OR_INPUT_CHECK_REJECTED')
    process.exitCode = 1
  }
}
