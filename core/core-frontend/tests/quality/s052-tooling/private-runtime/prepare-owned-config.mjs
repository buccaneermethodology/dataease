import { createHash, randomBytes } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const repo = resolve(here, '../../../../../..')
const bindingPath = process.env.S052_PRIVATE_BINDING_PATH
const expectedBinding = process.env.S052_PRIVATE_BINDING_SHA256
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
if (!bindingPath || resolve(bindingPath) !== bindingPath ||
  !expectedBinding || !/^[a-f0-9]{64}$/.test(expectedBinding)) {
  throw new Error('S052_PRIVATE_EXPLICIT_BINDING_PATH_AND_SHA256_REQUIRED')
}
if (!lstatSync(bindingPath).isFile() || lstatSync(bindingPath).isSymbolicLink()) {
  throw new Error('S052_PRIVATE_BINDING_REGULAR_FILE_REQUIRED')
}
if (sha(readFileSync(bindingPath)) !== expectedBinding) throw new Error('S052_PRIVATE_BINDING_DRIFT')
export const binding = JSON.parse(readFileSync(bindingPath, 'utf8'))
if (binding.binding_input_policy?.path !== bindingPath) throw new Error('S052_PRIVATE_EXPLICIT_BINDING_PATH_MISMATCH')
export const root = binding.bound_private_root
export const evidence = join(root, 'evidence')

export function verifyBoundInputs() {
  for (const key of ['bound_jar_candidate', 'bound_java', 'bound_node', 'bound_playwright_cli']) {
    const item = binding[key]
    const path = resolve(repo, item.path)
    if (!lstatSync(path).isFile() || lstatSync(path).isSymbolicLink() ||
      sha(readFileSync(path)) !== item.sha256) throw new Error(`S052_PRIVATE_BOUND_INPUT_DRIFT:${key}`)
  }
}

export function verifyPrepared() {
  if (realpathSync(root) !== root || !lstatSync(root).isDirectory() ||
    (lstatSync(root).mode & 0o777) !== 0o700) throw new Error('S052_PRIVATE_ROOT_REQUIRED')
  const config = join(root, 'config/application.yml')
  const fixed = join(root, 'home/opt/dataease3.0/config/application.yml')
  if (!readFileSync(config).equals(readFileSync(fixed))) throw new Error('S052_PRIVATE_DUAL_CONFIG_MISMATCH')
  for (const path of [config, fixed, join(root, 'credentials/substitule.json'),
    join(root, 'credentials/share-secret.json')]) {
    if (!lstatSync(path).isFile() || lstatSync(path).isSymbolicLink() ||
      (lstatSync(path).mode & 0o777) !== 0o600) throw new Error('S052_PRIVATE_FILE_MODE_REQUIRED')
  }
}

function prepare() {
  process.umask(0o077)
  verifyBoundInputs()
  if (existsSync(root)) throw new Error('S052_PRIVATE_ROOT_MUST_BE_NEW')
  for (let path = dirname(root); path !== dirname(path); path = dirname(path)) {
    if (existsSync(path) && lstatSync(path).isSymbolicLink()) throw new Error('S052_PRIVATE_SYMLINK_PARENT')
  }
  const basePath = resolve(repo, binding.base_contract_ref.path)
  if (sha(readFileSync(basePath)) !== binding.base_contract_ref.sha256) throw new Error('S052_PRIVATE_BASE_CONTRACT_DRIFT')
  const base = JSON.parse(readFileSync(basePath, 'utf8'))
  if (base.config_key_map.length !== 28) throw new Error('S052_PRIVATE_CONFIG_MAP_DRIFT')
  const config = {}
  for (const item of base.config_key_map) {
    if (item.key === 'dataease.default-pwd' || item.key === 'dataease.default-link-pwd') continue
    config[item.key] = item.planned_value_or_policy
  }
  config['server.port'] = binding.bound_port
  config['spring.datasource.username'] = `s052_${randomBytes(8).toString('hex')}`
  config['spring.datasource.password'] = randomBytes(32).toString('hex')
  mkdirSync(root, { mode: 0o700 })
  const directories = [
    'home/opt/dataease3.0/config', 'config', 'credentials', 'metadata', 'engine', 'cache',
    'logs', 'work/null', 'drivers', 'custom-drivers', 'data/excel', 'data/report',
    'data/font', 'data/static-resource', 'data/exportData', 'data/i18n', 'evidence'
  ]
  for (const path of directories) mkdirSync(join(root, path), { recursive: true, mode: 0o700 })
  // JSON是合法YAML；由Spring既有YamlPropertiesFactoryBean解析，不新增YAML解析器。
  const bytes = `${JSON.stringify(config, null, 2)}\n`
  for (const path of ['config/application.yml', 'home/opt/dataease3.0/config/application.yml']) {
    writeFileSync(join(root, path), bytes, { flag: 'wx', mode: 0o600 })
  }
  for (const path of ['credentials/substitule.json', 'credentials/share-secret.json']) {
    writeFileSync(join(root, path), '{}\n', { flag: 'wx', mode: 0o600 })
  }
  verifyPrepared()
  writeFileSync(join(evidence, 'preparation.json'), `${JSON.stringify({
    preparedAt: new Date().toISOString(), rootWasAbsent: true, port: binding.bound_port,
    mappedPolicies: 28, configuredKeys: Object.keys(config).sort(),
    omittedGeneratedSecretPolicies: ['dataease.default-pwd', 'dataease.default-link-pwd'],
    dualConfigBytesEqual: true, generatedH2PrincipalAndPassword: true,
    secretFilesInitiallyEmptyObjects: true, configCredentialMode: '0600', umask: '0077',
    metadataInitiallyEmpty: true, engineInitiallyEmpty: true,
    claim: '仅准备，不证明应用启动或端口归属'
  }, null, 2)}\n`, { flag: 'wx', mode: 0o600 })
  console.log('S052_PRIVATE_PREPARED: 双配置和新任务目录已生成，秘密未输出')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) prepare()
