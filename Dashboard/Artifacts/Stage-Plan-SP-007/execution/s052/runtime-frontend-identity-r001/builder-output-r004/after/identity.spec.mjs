import { test as base, expect } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { loadRuntime, verifyInputs, verifyPrepared, verifyRuntimeEnvironment, writePrivateOnce, expectedOptimizerIncludes } from './prepare-owned-frontend.mjs'

const safeError = fingerprint => new Error(`S052_FI_${fingerprint}`)
const requireTrue = (value, fingerprint) => { if (value !== true) throw safeError(fingerprint) }

// 消息仅作完整公开模板的布尔匹配；绝不返回捕获内容或动态name。
function classifyDiagnosticError(error) {
  const message = typeof error?.message === 'string' ? error.message : ''
  if (/^The requested module '[^'\r\n]+' does not provide an export named '[^'\r\n]+'$/.test(message)) return 'module_export_unavailable'
  if (/^Failed to fetch dynamically imported module: [^\r\n]+$/.test(message)) return 'dynamic_module_load_failed'
  if (error?.name === 'SyntaxError') return 'syntax_error_other'
  if (error?.name === 'TypeError') return 'type_error'
  if (error?.name === 'ReferenceError') return 'reference_error'
  return 'unclassified'
}

function classifyRequestFailure(request) {
  const failure = request.failure()
  if (typeof failure?.errorText !== 'string') return 'unavailable'
  switch (failure.errorText) {
    case 'net::ERR_ABORTED': return 'net_aborted'
    case 'net::ERR_FAILED': return 'net_failed'
    case 'net::ERR_CONNECTION_REFUSED': return 'net_connection_refused'
    case 'net::ERR_CONNECTION_RESET': return 'net_connection_reset'
    case 'net::ERR_TIMED_OUT': return 'net_timed_out'
    case 'net::ERR_NAME_NOT_RESOLVED': return 'net_name_not_resolved'
    default: return 'other_transport_failure'
  }
}

function diagnosticIncrement(object, key, diagnostic) {
  if (Number.isSafeInteger(object[key]) && object[key] >= 0 && object[key] < Number.MAX_SAFE_INTEGER) object[key]++
  else diagnostic.diagnosticIncomplete = true
}

function diagnosticPhase(phase) {
  return ['new_context', 'empty_real_bootstrap', 'real_module_login', 'private_storage_state', 'new_context_real_bootstrap', 'network_boundary', 'cleanup'].includes(phase) ? phase : 'unknown'
}

function networkDiagnostics() {
  return {
    diagnosticIncomplete: false,
    pageerrorKinds: { module_export_unavailable: 0, dynamic_module_load_failed: 0, syntax_error_other: 0, type_error: 0, reference_error: 0, unclassified: 0 },
    firstPageerror: null,
    requestfailedKinds: { net_aborted: 0, net_failed: 0, net_connection_refused: 0, net_connection_reset: 0, net_timed_out: 0, net_name_not_resolved: 0, other_transport_failure: 0, unavailable: 0 },
    failureSources: {
      active: { requestfailed_event: 0, route_handler: 0, websocket_handler: 0 },
      teardown: { requestfailed_event: 0, route_handler: 0, websocket_handler: 0 }
    }
  }
}

function bootstrapDiagnostics() {
  return { attemptCount: 0, lastCompletedSnapshot: null, lastCompletedEventOrdinal: null, evaluationRejected: false, evaluationRejectedEventOrdinal: null, diagnosticIncomplete: false }
}

// 只接受固定shape；坏诊断不会代替独立传回的原ready。
function projectBootstrapSnapshot(value) {
  const keys = ['expectedToken', 'userModuleImported', 'cacheModuleImported', 'storeAccessible', 'cacheAccessible', 'uidIsExpected', 'oidIsExpected', 'cacheUidMatchesStore', 'cacheOidMatchesStore', 'tokenIsNonemptyString', 'storeTokenMatchesCache', 'storeTimeMatchesCache', 'storeTimePositiveFinite', 'storeExpMatchesCache', 'emptyAuthSlots', 'ready']
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== keys.length + 1 || !keys.every(key => Object.hasOwn(value, key) && (value[key] === null || typeof value[key] === 'boolean')) || !Object.hasOwn(value, 'importFailureKind') || ![null, 'module_export_unavailable', 'dynamic_module_load_failed', 'syntax_error_other', 'type_error', 'reference_error', 'unclassified'].includes(value.importFailureKind)) return null
  return {
    expectedToken: value.expectedToken, userModuleImported: value.userModuleImported, cacheModuleImported: value.cacheModuleImported,
    storeAccessible: value.storeAccessible, cacheAccessible: value.cacheAccessible, uidIsExpected: value.uidIsExpected,
    oidIsExpected: value.oidIsExpected, cacheUidMatchesStore: value.cacheUidMatchesStore, cacheOidMatchesStore: value.cacheOidMatchesStore,
    tokenIsNonemptyString: value.tokenIsNonemptyString, storeTokenMatchesCache: value.storeTokenMatchesCache,
    storeTimeMatchesCache: value.storeTimeMatchesCache, storeTimePositiveFinite: value.storeTimePositiveFinite,
    storeExpMatchesCache: value.storeExpMatchesCache, emptyAuthSlots: value.emptyAuthSlots, ready: value.ready,
    importFailureKind: value.importFailureKind
  }
}

// 仅分类公开Playwright前缀/已知name；不输出原文、动态name或其它异常字段。
function classifyPrimaryFailure(error) {
  const message = typeof error === 'string' ? error : typeof error?.message === 'string' ? error.message : ''
  if (['page.evaluate: Execution context was destroyed', 'Execution context was destroyed'].some(prefix => message.startsWith(prefix))) return 'execution_context_replaced'
  if (['page.evaluate: Target page, context or browser has been closed', 'page.goto: Target page, context or browser has been closed', 'browserContext.newPage: Target page, context or browser has been closed', 'Target page, context or browser has been closed'].some(prefix => message.startsWith(prefix))) return 'page_or_context_closed'
  if (error?.name === 'TimeoutError') return 'playwright_timeout'
  return 'unclassified'
}

function privateRegular(path) {
  const stat = lstatSync(path)
  requireTrue(stat.isFile() && !stat.isSymbolicLink() && realpathSync(path) === path && (stat.mode & 0o777) === 0o600, 'PRIVATE_FILE_REQUIRED')
}

// 只在未来真实运行内读取当前任务凭据；值/派生摘要不进入结果或断言。
function ownPassword(contract) {
  const path = join(contract.paths.backend_root, 'credentials/substitule.json')
  privateRegular(path)
  const value = JSON.parse(readFileSync(path, 'utf8')).pwd
  requireTrue(typeof value === 'string' && value.length > 0, 'OWN_CREDENTIAL_NOT_READY')
  return value
}

function startupLogGate(contract) {
  const path = join(contract.paths.backend_root, 'logs')
  const names = readdirSync(path).filter(name => name === 'info.log' || name === 'error.log').sort()
  requireTrue(names.includes('info.log') && names.includes('error.log'), 'BACKEND_LOGS_NOT_READY')
  let genericErrors = 0
  let initializationErrors = 0
  for (const name of names) {
    const file = join(path, name)
    privateRegular(file)
    const lines = readFileSync(file, 'utf8').split(/\r?\n/)
    genericErrors += lines.filter(line => /\bERROR\b/.test(line)).length
    initializationErrors += lines.filter(line => /Fail to init engine connection|DataSourceInitStartListener.*(?:ERROR|Exception)|JsonUtil.*(?:H2|file:)|H2.*file:.*(?:reject|denied|not allowed)/i.test(line)).length
  }
  // 在任何auth负例之前取完整当前启动窗口；负例会由真实DEException合法写ERROR。
  requireTrue(genericErrors === 0 && initializationErrors === 0, 'BACKEND_INITIALIZATION_ERROR')
  return { logsPresent: true, startupGenericErrorCount: genericErrors, initializationFingerprintCount: initializationErrors, window: 'complete current startup logs before authentication cases; not final EOF' }
}

async function backendReadiness(contract) {
  const origin = `http://127.0.0.1:${contract.vite_configuration.ports.backend}`
  const result = { modelDesktop: false, communityUserInfo: false, engineH2Record: false }
  const get = async path => {
    const response = await fetch(origin + path, { signal: AbortSignal.timeout(10000), redirect: 'error' })
    requireTrue(response.status === 200, 'BACKEND_HTTP_NOT_READY')
    const body = await response.json()
    requireTrue(!Object.hasOwn(body ?? {}, 'code') || body.code === 0, 'BACKEND_BUSINESS_NOT_READY')
    return body && typeof body === 'object' && Object.hasOwn(body, 'data') ? body.data : body
  }
  result.modelDesktop = await get('/de2api/model') === true
  const user = await get('/de2api/user/info')
  result.communityUserInfo = user?.id === '1' && user?.oid === '1'
  await expect.poll(async () => {
    try {
      const engine = await get('/de2api/engine/getEngine')
      result.engineH2Record = typeof engine?.id === 'string' && engine.id.length > 0 && engine.type === 'h2'
      return result.engineH2Record
    } catch { return false }
  }, { timeout: 10000, message: 'S052_FI_BACKEND_ENGINE_NOT_READY' }).toBe(true)
  requireTrue(result.modelDesktop && result.communityUserInfo, 'BACKEND_IDENTITY_NOT_READY')
  return { ...result, startupLogs: startupLogGate(contract) }
}

function resolvedConfigObservation(server, contract) {
  const actual = server.config
  const planned = contract.vite_configuration.generated_wrapper.config
  const allowed = [...planned.server.fs.allow].sort()
  const actualAllowed = [...actual.server.fs.allow].sort()
  // 原依赖根已包含Vite client，当前正常路径无需额外client条目。
  requireTrue(actual.root === planned.root && actual.cacheDir === planned.cacheDir && actual.envDir === planned.envDir && actual.mode === 'dev', 'RESOLVED_ROOT_OR_MODE')
  requireTrue(actual.server.fs.strict === true && JSON.stringify(actualAllowed) === JSON.stringify(allowed), 'RESOLVED_FS_ALLOW')
  for (const pattern of ['.env', '.env.*', '*.{crt,pem}', '**/.git/**']) requireTrue(actual.server.fs.deny.includes(pattern), 'RESOLVED_FS_DENY')
  requireTrue(actual.server.host === '127.0.0.1' && actual.server.port === 18348 && actual.server.strictPort === true, 'RESOLVED_SERVER_BINDING')
  const backend = `http://127.0.0.1:${contract.vite_configuration.ports.backend}`
  for (const prefix of ['/api', '/api/f']) requireTrue(actual.server.proxy?.[prefix]?.target === backend, 'RESOLVED_PROXY_TARGET')
  const expectedIncludes = expectedOptimizerIncludes(contract)
  requireTrue(actual.optimizeDeps?.noDiscovery === true && JSON.stringify(actual.optimizeDeps.include) === JSON.stringify(expectedIncludes), 'RESOLVED_OPTIMIZER_POLICY')
  return { root: actual.root, cacheDir: actual.cacheDir, envDir: actual.envDir, mode: actual.mode, fs: { strict: true, allow: actualAllowed, defaultDenyPreserved: true }, port: actual.server.port, bothProxyTargetsOwned: true, optimizeDeps: { noDiscovery: true, includeCount: actual.optimizeDeps.include.length, uniqueIncludeCount: new Set(actual.optimizeDeps.include).size, reviewedOverlayCount: 139, matchesReviewedMerge: true } }
}

const test = base.extend({
  ownedVite: [async ({}, use) => {
    let server
    let contract
    let primaryError = null
    let cleanupError = null
    const observed = { schema_version: 's052_owned_vite_fixture_observation_v1', created: false, listened: false, closeReturned: false, ownedHttpServerNotListening: null, setupOrUseFailed: false, cleanupFailed: false, JavaRawExit: 'Unknown', fullResourceCleanup: 'Unknown', preHandleFailureCleanup: 'Unknown' }
    try {
      const setup = loadRuntime()
      contract = setup.contract
      verifyRuntimeEnvironment(contract)
      verifyInputs()
      verifyPrepared(setup.binding, contract)
      observed.backendReadiness = await backendReadiness(contract)
      const { createServer } = await import('vite')
      server = await createServer({ configFile: contract.vite_configuration.generated_wrapper.path, mode: 'dev', clearScreen: false })
      observed.created = true
      observed.resolvedConfig = resolvedConfigObservation(server, contract)
      await server.listen()
      requireTrue(server.httpServer?.listening === true, 'VITE_NOT_LISTENING')
      observed.listened = true
      await use({ contract })
    } catch {
      observed.setupOrUseFailed = true
      primaryError = safeError('VITE_FIXTURE_SETUP_OR_USE_FAILED')
    } finally {
      if (server) {
        try {
          await server.close()
          observed.closeReturned = true
          observed.ownedHttpServerNotListening = server.httpServer?.listening === false
          requireTrue(observed.ownedHttpServerNotListening, 'VITE_STILL_LISTENING')
        } catch {
          observed.cleanupFailed = true
          cleanupError = safeError('VITE_FIXTURE_CLEANUP_FAILED')
        }
      }
      if (contract) {
        try { writePrivateOnce(join(contract.paths.evidence, 'vite-fixture-observations.json'), observed) }
        catch {
          observed.cleanupFailed = true
          cleanupError = cleanupError ?? safeError('VITE_FIXTURE_EVIDENCE_WRITE_FAILED')
        }
      }
    }
    // 不让finally覆盖主错误；标准case本身的错误仍由Playwright保留。
    const errors = [primaryError, cleanupError].filter(Boolean)
    if (errors.length === 2) throw new AggregateError(errors, 'S052_FI_VITE_PRIMARY_AND_CLEANUP_FAILED')
    if (errors.length) throw errors[0]
  }, { scope: 'worker', timeout: 180000 }]
})

function mutationPath(path) {
  return /\/(?:saveCanvas|updateCanvas)(?:\/|$)/i.test(path) ||
    /\/datasource\/(?:save|update|uploadFile|uploadCsv)(?:\/|$)/i.test(path) ||
    /\/dataset(?:Tree)?\/(?:create|save|update)(?:\/|$)/i.test(path) ||
    /\/engine\/(?:save|validate)(?:\/|$)/i.test(path) ||
    /\/(?:uploadCsv|csvUpload)(?:\/|$)/i.test(path)
}

async function guardedContext(browser, contract, aggregate, sampling, statePath) {
  const context = await browser.newContext({ ...(statePath ? { storageState: statePath } : {}), serviceWorkers: 'block', locale: contract.locale_fixture_r004.fixture_locale })
  const allowed = new Set(contract.network_and_secret_evidence.page_origins_allow)
  const paths = new Map()
  const observation = { requestCount: 0, loginPostCount: 0, loginResponseCount: 0, loginResponseHttpOkCount: 0, dekeyResponseHttpOkCount: 0, deniedBusinessMutationCount: 0, deniedExternalCount: 0, requestFailureCount: 0, teardownRequestFailureCount: 0, moduleHttpFailureCount: 0, pageErrorCount: 0, websocketCount: 0 }
  const tracked = { context, observation, paths, closing: false }
  observation.diagnostics = networkDiagnostics()
  aggregate.push(tracked)
  const routeFailure = (source, request) => {
    if (tracked.closing) observation.teardownRequestFailureCount++
    else observation.requestFailureCount++
    const diagnostic = observation.diagnostics
    try {
      diagnosticIncrement(diagnostic.failureSources[tracked.closing ? 'teardown' : 'active'], source, diagnostic)
      if (source === 'requestfailed_event') {
        let kind = 'unavailable'
        try { kind = classifyRequestFailure(request) } catch { diagnostic.diagnosticIncomplete = true }
        diagnosticIncrement(diagnostic.requestfailedKinds, kind, diagnostic)
      }
    } catch { diagnostic.diagnosticIncomplete = true }
  }
  try {
    await context.route('**/*', async route => {
      try {
        const request = route.request()
        const url = new URL(request.url())
        observation.requestCount++
        if (!allowed.has(url.origin)) { observation.deniedExternalCount++; await route.abort(); return }
        const key = `${request.method()} ${url.pathname}`
        paths.set(key, (paths.get(key) ?? 0) + 1)
        if (mutationPath(url.pathname)) { observation.deniedBusinessMutationCount++; await route.abort(); return }
        if (url.pathname === '/api/login/localLogin' && request.method() === 'POST') observation.loginPostCount++
        await route.continue()
      } catch { routeFailure('route_handler') }
    })
    await context.routeWebSocket('**/*', async route => {
      try {
        const url = new URL(route.url())
        const origin = url.origin.replace(/^ws/, 'http')
        if (!allowed.has(origin)) { observation.deniedExternalCount++; await route.close(); return }
        observation.websocketCount++
        route.connectToServer()
      } catch { routeFailure('websocket_handler') }
    })
    context.on('requestfailed', request => routeFailure('requestfailed_event', request))
    context.on('response', response => {
      const url = new URL(response.url())
      if (url.pathname === '/api/login/localLogin' && response.request().method() === 'POST') {
        observation.loginResponseCount++
        if (response.status() === 200) observation.loginResponseHttpOkCount++
      }
      if (url.pathname === '/api/dekey' && response.status() === 200) observation.dekeyResponseHttpOkCount++
      if (response.status() >= 400 && (url.pathname.startsWith('/src/') || url.pathname.startsWith('/config/') || url.pathname === '/index.html' || url.pathname === '/')) observation.moduleHttpFailureCount++
    })
    context.on('page', page => { page.on('pageerror', error => {
      observation.pageErrorCount++
      const diagnostic = observation.diagnostics
      try {
        diagnosticIncrement(sampling, 'eventOrdinal', diagnostic)
        let kind = 'unclassified'
        try { kind = classifyDiagnosticError(error) } catch { diagnostic.diagnosticIncomplete = true }
        diagnosticIncrement(diagnostic.pageerrorKinds, kind, diagnostic)
        if (diagnostic.firstPageerror === null) diagnostic.firstPageerror = {
          kind, phase: diagnosticPhase(sampling.phase), eventOrdinal: sampling.eventOrdinal,
          bootstrapAttemptOrdinal: sampling.bootstrapAttemptOrdinal, module_public_id: null
        }
      } catch { diagnostic.diagnosticIncomplete = true }
    }) })
    return { context, observation }
  } catch {
    try { await closeContext(context, aggregate) }
    catch {
      throw new AggregateError([safeError('CONTEXT_GUARD_SETUP_FAILED'), safeError('CONTEXT_GUARD_CLEANUP_FAILED')], 'S052_FI_CONTEXT_GUARD_PRIMARY_AND_CLEANUP_FAILED')
    }
    throw safeError('CONTEXT_GUARD_SETUP_FAILED')
  }
}

function assertNetwork(aggregate) {
  for (const { observation } of aggregate) {
    requireTrue(observation.deniedBusinessMutationCount === 0, 'UNEXPECTED_BUSINESS_MUTATION')
    requireTrue(observation.deniedExternalCount === 0, 'EXTERNAL_ORIGIN_REQUESTED')
    requireTrue(observation.requestFailureCount === 0 && observation.moduleHttpFailureCount === 0 && observation.pageErrorCount === 0, 'PAGE_OR_NETWORK_NOT_READY')
  }
}

async function closeContext(context, network) {
  const tracked = network.find(item => item.context === context)
  if (tracked) tracked.closing = true
  await context.close()
}

// 每个浏览器回调内部捕获原异常，只返回固定fingerprint/布尔，不把Axios或秘密值抛回Node。
async function bootstrap(page, contract, expectedToken, diagnostic, sampling) {
  await page.goto(contract.normal_identity_setup.bootstrap_url, { waitUntil: 'domcontentloaded' })
  await expect.poll(async () => {
    diagnosticIncrement(diagnostic, 'attemptCount', diagnostic)
    diagnosticIncrement(sampling, 'bootstrapAttemptOrdinal', diagnostic)
    let evaluated
    try {
      evaluated = await page.evaluate(async expected => {
        const snapshot = {
          expectedToken: expected, userModuleImported: null, cacheModuleImported: null,
          storeAccessible: null, cacheAccessible: null, uidIsExpected: null, oidIsExpected: null,
          cacheUidMatchesStore: null, cacheOidMatchesStore: null, tokenIsNonemptyString: null,
          storeTokenMatchesCache: null, storeTimeMatchesCache: null, storeTimePositiveFinite: null,
          storeExpMatchesCache: null, emptyAuthSlots: null, ready: null, importFailureKind: null
        }
        // 仅import自己的catch调用此分类；后续Store/cache异常不分类为import失败。
        const importKind = error => {
          try {
            const message = typeof error?.message === 'string' ? error.message : ''
            if (/^The requested module '[^'\r\n]+' does not provide an export named '[^'\r\n]+'$/.test(message)) return 'module_export_unavailable'
            if (/^Failed to fetch dynamically imported module: [^\r\n]+$/.test(message)) return 'dynamic_module_load_failed'
            if (error?.name === 'SyntaxError') return 'syntax_error_other'
            if (error?.name === 'TypeError') return 'type_error'
            if (error?.name === 'ReferenceError') return 'reference_error'
          } catch {}
          return 'unclassified'
        }
        try {
          snapshot.userModuleImported = false
          const { useUserStoreWithOut } = await import('/src/store/modules/user.ts').catch(error => { snapshot.importFailureKind = importKind(error); throw error })
          snapshot.userModuleImported = true
          snapshot.cacheModuleImported = false
          const { useCache } = await import('/src/hooks/web/useCache.ts').catch(error => { snapshot.importFailureKind = importKind(error); throw error })
          snapshot.cacheModuleImported = true
          snapshot.storeAccessible = false
          const store = useUserStoreWithOut()
          snapshot.storeAccessible = true
          snapshot.cacheAccessible = false
          const { wsCache } = useCache()
          snapshot.cacheAccessible = true
          const token = wsCache.get('user.token')
          const ready = (snapshot.uidIsExpected = (store.getUid === '1')) && (snapshot.oidIsExpected = (store.getOid === '1')) && (snapshot.cacheUidMatchesStore = (wsCache.get('user.uid') === store.getUid)) && (snapshot.cacheOidMatchesStore = (wsCache.get('user.oid') === store.getOid)) &&
            (expected ? (snapshot.tokenIsNonemptyString = (typeof token === 'string')) && (snapshot.tokenIsNonemptyString = (token.length > 0)) && (snapshot.storeTokenMatchesCache = (store.getToken === token)) && (snapshot.storeTimeMatchesCache = (store.getTime === wsCache.get('user.time'))) && (snapshot.storeTimePositiveFinite = (Number.isFinite(store.getTime))) && (snapshot.storeTimePositiveFinite = null, snapshot.storeTimePositiveFinite = (store.getTime > 0)) && (snapshot.storeExpMatchesCache = (store.getExp === wsCache.get('user.exp'))) : (snapshot.emptyAuthSlots = (!token && !store.getToken && !wsCache.get('user.time'))))
          snapshot.ready = ready
          return { ready, snapshot }
        } catch {
          snapshot.ready = false
          return { ready: false, snapshot }
        }
      }, expectedToken)
    } catch (error) {
      diagnostic.evaluationRejected = true
      diagnosticIncrement(sampling, 'eventOrdinal', diagnostic)
      diagnostic.evaluationRejectedEventOrdinal = sampling.eventOrdinal
      throw error
    }
    // 原ready独立于诊断投影；无效shape只标incomplete，保留上一已完成样本。
    const ready = evaluated.ready
    diagnosticIncrement(sampling, 'eventOrdinal', diagnostic)
    try {
      const projected = projectBootstrapSnapshot(evaluated.snapshot)
      if (projected === null) diagnostic.diagnosticIncomplete = true
      else {
        diagnostic.lastCompletedSnapshot = projected
        diagnostic.lastCompletedEventOrdinal = sampling.eventOrdinal
      }
    } catch { diagnostic.diagnosticIncomplete = true }
    return ready
  }, { timeout: 30000, message: 'S052_FI_REAL_BOOTSTRAP_NOT_READY' }).toBe(true)
}

async function realLogin(page, password, negative) {
  return page.evaluate(async ({ password, negative }) => {
    const result = { modulesLoaded: false, dekeyReady: false, encryptionReady: false, actualLoginResolved: false, tokenReturned: false, applicationRejected: false, wrongPasswordMessageMatched: false, cacheTokenAbsent: false, cacheWrittenByRealModule: false, fingerprint: 'SETUP_NOT_READY' }
    try {
      const { ensureDekey, rsaEncryp } = await import('/src/utils/encryption.ts')
      const { loginApi } = await import('/src/api/login.ts')
      const { useCache } = await import('/src/hooks/web/useCache.ts')
      const { wsCache } = useCache()
      result.modulesLoaded = true
      await ensureDekey()
      result.dekeyReady = true
      const name = rsaEncryp('admin')
      const pwd = rsaEncryp(password)
      if (typeof name !== 'string' || !name || typeof pwd !== 'string' || !pwd) return { ...result, fingerprint: 'ENCRYPTION_NOT_READY' }
      result.encryptionReady = true
      try {
        const response = await loginApi({ name, pwd })
        result.actualLoginResolved = true
        const data = response?.data
        result.tokenReturned = typeof data?.token === 'string' && data.token.length > 0
        if (!negative && response?.code === 0 && result.tokenReturned && typeof data.exp === 'number' && Number.isFinite(data.exp) && data.exp >= 0) {
          wsCache.set('user.token', data.token)
          wsCache.set('user.exp', data.exp)
          wsCache.set('user.time', Date.now())
          result.cacheWrittenByRealModule = wsCache.get('user.token') === data.token && wsCache.get('user.exp') === data.exp && Number.isFinite(wsCache.get('user.time'))
          result.fingerprint = 'REAL_LOGIN_TOKEN_AND_CACHE'
        } else result.fingerprint = 'LOGIN_RESPONSE_NOT_ACCEPTED'
      } catch (error) {
        // 当前community错误口令分支的3个公开译文；其它异常一律不算负控成功。
        const message = typeof error === 'string' ? error : error?.response?.data?.msg
        result.wrongPasswordMessageMatched = ['用户名或密码错误', '用戶名或密碼錯誤', 'Username or password is incorrect'].includes(message)
        result.applicationRejected = negative && result.dekeyReady && result.encryptionReady && result.wrongPasswordMessageMatched
        result.fingerprint = result.applicationRejected ? 'EXACT_APPLICATION_WRONG_PASSWORD_REJECTION' : 'LOGIN_OR_TRANSPORT_FAILURE'
      }
      result.cacheTokenAbsent = !wsCache.get('user.token')
      return result
    } catch { return { ...result, fingerprint: 'MODULE_OR_DEKEY_FAILURE' } }
  }, { password, negative })
}

async function runIdentityCase(caseId, browser, contract) {
  const contexts = []
  const network = []
  let primaryError = null
  const cleanupErrors = []
  let stage = 'new_context'
  const sampling = { phase: stage, eventOrdinal: 0, bootstrapAttemptOrdinal: 0 }
  const diagnostics = { empty_real_bootstrap: bootstrapDiagnostics(), new_context_real_bootstrap: bootstrapDiagnostics() }
  const result = { schema_version: 's052_frontend_identity_case_observation_v1', caseId, sourceScope: 'identity API setup only; no CSV/chart/business save implemented', actualResult: 'not_ready', primaryFailureStage: null, primaryFailureKind: null, cleanupFailureCount: 0, JavaRawExit: 'Unknown', identityIsRealPermissionsProof: false, diagnostics }
  try {
    const first = await guardedContext(browser, contract, network, sampling)
    contexts.push(first.context)
    const page = await first.context.newPage()
    stage = 'empty_real_bootstrap'
    sampling.phase = stage
    await bootstrap(page, contract, false, diagnostics.empty_real_bootstrap, sampling)
    result.emptyTokenBootstrapObserved = true
    result.emptyContextLocaleMatchesFixture = await page.evaluate(expectedLocale => navigator.language === expectedLocale, contract.locale_fixture_r004.fixture_locale)
    requireTrue(result.emptyContextLocaleMatchesFixture, 'EMPTY_CONTEXT_LOCALE_MISMATCH')
    let password = ownPassword(contract)
    if (caseId === 'FI02') {
      let wrong = `S052-wrong-${randomBytes(32).toString('hex')}`
      requireTrue(wrong !== password, 'WRONG_PASSWORD_MUST_DIFFER')
      password = wrong
      wrong = null
    }
    stage = 'real_module_login'
    sampling.phase = stage
    try { result.login = await realLogin(page, password, caseId === 'FI02') }
    finally { password = null }
    requireTrue(result.login.modulesLoaded && result.login.dekeyReady && result.login.encryptionReady, 'REAL_AUTH_MODULES_NOT_READY')
    requireTrue(first.observation.loginPostCount === 1 && first.observation.loginResponseCount === 1 && first.observation.loginResponseHttpOkCount === 1 && first.observation.dekeyResponseHttpOkCount >= 1, 'AUTH_APPLICATION_RESPONSE_NOT_OBSERVED')
    if (caseId === 'FI01') {
      requireTrue(result.login.actualLoginResolved && result.login.tokenReturned && result.login.cacheWrittenByRealModule, 'NORMAL_LOGIN_NOT_ACCEPTED')
      stage = 'private_storage_state'
      sampling.phase = stage
      requireTrue(!existsSync(contract.paths.secret_auth_state), 'STORAGE_STATE_MUST_BE_NEW')
      await first.context.storageState({ path: contract.paths.secret_auth_state })
      privateRegular(contract.paths.secret_auth_state)
      result.storageStateMode0600 = true
      await closeContext(first.context, network)
      contexts.splice(contexts.indexOf(first.context), 1)
      stage = 'new_context_real_bootstrap'
      sampling.phase = stage
      const second = await guardedContext(browser, contract, network, sampling, contract.paths.secret_auth_state)
      contexts.push(second.context)
      const restored = await second.context.newPage()
      await bootstrap(restored, contract, true, diagnostics.new_context_real_bootstrap, sampling)
      result.freshContextRealUidOidAndCacheStoreConsistent = true
      result.restoredContextLocaleMatchesFixture = await restored.evaluate(expectedLocale => navigator.language === expectedLocale, contract.locale_fixture_r004.fixture_locale)
      requireTrue(result.restoredContextLocaleMatchesFixture, 'RESTORED_CONTEXT_LOCALE_MISMATCH')
      result.expZeroAllowed = true
    } else {
      requireTrue(result.login.applicationRejected && result.login.wrongPasswordMessageMatched && !result.login.tokenReturned && result.login.cacheTokenAbsent, 'WRONG_PASSWORD_NOT_APPLICATION_REJECTION')
    }
    stage = 'network_boundary'
    sampling.phase = stage
    assertNetwork(network)
    result.actualResult = 'observed_pass_bounded_case_candidate'
  } catch (error) {
    result.primaryFailureStage = stage
    result.primaryFailureKind = classifyPrimaryFailure(error)
    primaryError = safeError(`${caseId}_FAILED_AT_${stage.toUpperCase()}`)
  } finally {
    sampling.phase = 'cleanup'
    for (const context of contexts.reverse()) {
      try { await closeContext(context, network) } catch { cleanupErrors.push(safeError(`${caseId}_CONTEXT_CLOSE_FAILED`)) }
    }
    try { assertNetwork(network) } catch { cleanupErrors.push(safeError(`${caseId}_FINAL_NETWORK_BOUNDARY_FAILED`)) }
    result.cleanupFailureCount = cleanupErrors.length
    if (cleanupErrors.length) result.actualResult = 'not_ready'
    try {
      result.network = network.map(({ observation, paths }) => ({ ...observation, methodPathsWithoutQuery: [...paths].map(([methodPath, count]) => ({ methodPath, count })) }))
      // 两个case自己的实际计数，非硬编码“无业务写”声明。
      writePrivateOnce(join(contract.paths.evidence, `${caseId.toLowerCase()}-identity-observations.json`), result)
    } catch { cleanupErrors.push(safeError(`${caseId}_EVIDENCE_WRITE_FAILED`)) }
  }
  const errors = [primaryError, ...cleanupErrors].filter(Boolean)
  if (errors.length > 1) throw new AggregateError(errors, `S052_FI_${caseId}_PRIMARY_AND_CLEANUP_FAILURES`)
  if (errors.length) throw errors[0]
}

test('FI01 正常真实登录与新context消费任务私有state', async ({ ownedVite, browser }) => {
  await runIdentityCase('FI01', browser, ownedVite.contract)
})

test('FI02 一次错误任务口令由真实应用明确拒绝', async ({ ownedVite, browser }) => {
  await runIdentityCase('FI02', browser, ownedVite.contract)
})
