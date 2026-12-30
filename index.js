// UUMit 远程访问 DSH 纯插件：插件在 DSH 进程内连上 UUMit 通道，
// 把 DSH 自己的网页登记为应用。浏览器端（client.js）在侧栏底部放入口，主人在 DSH 页面内的面板里连接、选择谁能用、邀请与授权。
import { RemoteAgent } from './src/agent.js'
import { Store, defaultHome } from './src/control/store.js'
import { InnerAuth } from './src/proxy/inner-auth.js'
import { LoopbackProxy, createTunnelServer } from './src/proxy/loopback.js'
import { LOCAL_ONLY_PREFIX } from './src/proxy/gate.js'
import { createManagementHandler } from './src/ui/routes.js'
import { registerTool } from './src/tool.js'
import { detectHost, PACKAGE, VERSION } from './src/compat/host.js'
import { probeCapabilities } from './src/compat/capabilities.js'
import { evaluateCompatibility, publicCompat } from './src/compat/guard.js'
import { normalizeLocale } from './src/i18n.js'

export { VERSION }
export const name = 'uumit-remote'
// cordis 的 inject 只有必需服务；Agent 工具在 tools 服务可用时经 ctx.inject 挂载，缺失时不影响插件启动
export const inject = ['webServer', 'connection']

// 目录选择器接管：仅在插件本体启用期间动态切换到网页内浏览后端。
// 插件行被禁用时，恢复宿主默认的 directory-picker-auto，避免原生/auto 选择器被静态补丁永久关掉。
const DIRECTORY_PICKER_AUTO_PACKAGE = '@deepseek-ai/dsh-host-directory-picker-auto'
const DIRECTORY_PICKER_BROWSE_PACKAGE = '@deepseek-ai/dsh-host-directory-picker-browse'
const DIRECTORY_PICKER_SURFACE_PACKAGE = '@deepseek-ai/dsh-client-ui-directory-picker-browse'
const DIRECTORY_PICKER_ADVERT_KEY = '__DSH_DIRECTORY_PICKER_BACKEND__'
const DIRECTORY_PICKER_RESTORE_KEY = '__UUMIT_DIRECTORY_PICKER_RESTORE__'

/** DSH 0.2/0.3 需要由插件切到网页浏览后端；0.4 起由宿主原生注册，继续接管会重复占用服务。 */
export function dshNeedsDirectoryPickerTakeover(host) {
  const version = String(host?.dshVersion || '')
  const match = /^v?(\d+)\.(\d+)/.exec(version)
  if (!match) return true
  const major = Number(match[1])
  const minor = Number(match[2])
  return major === 0 && minor < 4
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function currentDirectoryPicker(ctx) {
  try {
    return typeof ctx?.get === 'function' ? ctx.get('directoryPicker') : ctx?.directoryPicker
  } catch {
    return undefined
  }
}

function pickerKindOf(service) {
  try {
    const capability = service && typeof service.capability === 'function' ? service.capability() : null
    if (capability && typeof capability.kind === 'string' && capability.kind) return capability.kind
  } catch {
    // capability 读取失败时按未知处理
  }
  return null
}

async function waitForPickerKind(ctx, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const kind = pickerKindOf(currentDirectoryPicker(ctx))
    if (kind) return kind
    await delay(25)
  }
  return null
}

async function waitForPickerGone(ctx, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (currentDirectoryPicker(ctx) === undefined) return
    await delay(25)
  }
}

function loaderOf(ctx) {
  try {
    return typeof ctx?.get === 'function' ? ctx.get('loader') : ctx?.loader
  } catch {
    return undefined
  }
}

function findAutoPickerEntry(loader) {
  try {
    if (loader && typeof loader.resolve === 'function') {
      const entry = loader.resolve('directory-picker')
      if (entry && entry.options && entry.options.name === DIRECTORY_PICKER_AUTO_PACKAGE) return entry
    }
  } catch {
    // 没有这个 id 时回落遍历
  }
  try {
    if (loader && typeof loader.entries === 'function') {
      for (const entry of loader.entries()) {
        if (!entry || !entry.options) continue
        if (entry.options.id === 'directory-picker' && entry.options.name === DIRECTORY_PICKER_AUTO_PACKAGE) return entry
      }
    }
  } catch {
    // 条目列表不可读时按不存在处理
  }
  return undefined
}

function hasPickerSurfaceEntry(loader) {
  try {
    if (!loader || typeof loader.entries !== 'function') return false
    for (const entry of loader.entries()) {
      if (!entry || entry.disabled) continue
      if (entry.options && entry.options.name === DIRECTORY_PICKER_SURFACE_PACKAGE) return true
    }
  } catch {
    // 条目列表不可读时按不存在处理
  }
  return false
}

async function createLoaderEntry(loader, name) {
  const id = await loader.create({ name })
  try {
    const entry = typeof loader.resolve === 'function' ? loader.resolve(id) : undefined
    if (entry && entry.fiber && typeof entry.fiber.await === 'function') await entry.fiber.await()
  } catch {
    // 条目已创建但等待失败时仍保留 id，由清理阶段统一移除
  }
  return id
}

async function removeLoaderEntry(loader, id) {
  if (!id) return
  let entry
  try {
    entry = typeof loader.resolve === 'function' ? loader.resolve(id) : undefined
  } catch {
    entry = undefined
  }
  if (!entry) return
  const disposal = entry.fiber && typeof entry.fiber.dispose === 'function' ? entry.fiber.dispose() : undefined
  try {
    if (typeof loader.remove === 'function') loader.remove(id)
  } catch {
    // 条目已随上下文释放
  }
  if (disposal && typeof disposal.then === 'function') {
    try {
      await disposal
    } catch {
      // 释放失败不阻塞恢复宿主选择器
    }
  }
}

function installDirectoryPickerTakeover(ctx, log) {
  if (typeof ctx?.effect !== 'function') return
  const loader = loaderOf(ctx)
  if (!loader || typeof loader.create !== 'function') return
  const autoEntry = findAutoPickerEntry(loader)
  if (!autoEntry) return
  const originalDisabled = Boolean(autoEntry.options && autoEntry.options.disabled)
  const taken = !originalDisabled

  const setup = async () => {
    let restoreKind = null
    let offInject = null
    let backendId = null
    let surfaceId = null
    const restoreAuto = async () => {
      if (!taken) return
      try {
        await autoEntry.update({ disabled: originalDisabled })
      } catch (err) {
        log.warn?.(`directory picker restore failed: ${err && err.message}`)
      }
    }
    try {
      if (taken) {
        restoreKind = await waitForPickerKind(ctx)
        await autoEntry.update({ disabled: true })
        await waitForPickerGone(ctx)
      }
      if (typeof ctx.on === 'function') {
        try {
          offInject = ctx.on('webserver/index-inject', (table) => {
            if (!Array.isArray(table)) return
            if (!table.some((row) => row && row.kind === 'global' && row.name === DIRECTORY_PICKER_ADVERT_KEY)) {
              table.push({ kind: 'global', name: DIRECTORY_PICKER_ADVERT_KEY, value: { kind: 'browse' } })
            }
            table.push({
              kind: 'global',
              name: DIRECTORY_PICKER_RESTORE_KEY,
              value: { kind: restoreKind || 'browse' },
            })
          })
        } catch {
          offInject = null
        }
      }
      backendId = await createLoaderEntry(loader, DIRECTORY_PICKER_BROWSE_PACKAGE)
      if (!hasPickerSurfaceEntry(loader)) surfaceId = await createLoaderEntry(loader, DIRECTORY_PICKER_SURFACE_PACKAGE)
    } catch (err) {
      log.warn?.(`directory picker takeover failed: ${err && err.message}`)
      if (surfaceId) await removeLoaderEntry(loader, surfaceId)
      if (backendId) await removeLoaderEntry(loader, backendId)
      if (typeof offInject === 'function') {
        try {
          offInject()
        } catch {
          // 监听器已释放
        }
      }
      await restoreAuto()
      return undefined
    }
    return async () => {
      if (surfaceId) await removeLoaderEntry(loader, surfaceId)
      if (backendId) await removeLoaderEntry(loader, backendId)
      if (typeof offInject === 'function') {
        try {
          offInject()
        } catch {
          // 监听器已释放
        }
      }
      await restoreAuto()
    }
  }

  try {
    const task = ctx.effect(setup, 'uumit-remote: directory picker takeover')
    if (task && typeof task.catch === 'function') {
      task.catch((err) => log.warn?.(`directory picker takeover failed: ${err && err.message}`))
    }
  } catch (err) {
    log.warn?.(`directory picker takeover skipped: ${err && err.message}`)
  }
}

// DSH 0.3 的 connection.admit() 内部会读取 connection.authentication，cordis 要求调用方上下文
// 声明该依赖；0.2 没有这个服务，所以用子上下文可选注入：有则拿到可调用 admit 的 connection 代理，
// 没有则继续走 0.2 的 requestRejection。
function managementConnection(ctx) {
  let connection = ctx.connection
  if (typeof ctx.inject === 'function') {
    try {
      ctx.inject(['connection.authentication'], (sub) => {
        connection = sub.connection
        const reset = () => {
          connection = ctx.connection
        }
        if (typeof sub.effect === 'function') sub.effect(() => reset)
        else if (typeof sub.on === 'function') sub.on('dispose', reset)
      })
    } catch {
      // 旧版没有 connection.authentication，沿用原 connection
    }
  }
  const initial = ctx.connection
  const view = {}
  if (initial && typeof initial.requestRejection === 'function') {
    view.requestRejection = (request) => connection.requestRejection(request)
  } else if (initial && typeof initial.admit === 'function') {
    view.admit = (request) => connection.admit(request)
  }
  return view
}

function loggerOf(ctx) {
  if (ctx && typeof ctx.logger === 'function') {
    try {
      return ctx.logger('uumit-remote')
    } catch {
      // 回落到 console
    }
  }
  return console
}

function safeOrigin(ctx) {
  try {
    return typeof ctx?.webServer?.getOrigin === 'function' ? ctx.webServer.getOrigin() : null
  } catch {
    return null
  }
}

function disposeAll(disposers) {
  for (const d of disposers.splice(0)) {
    try {
      d()
    } catch {
      // 已随上下文释放
    }
  }
}

function onDispose(ctx, stop) {
  if (typeof ctx?.effect === 'function') {
    try {
      ctx.effect(() => stop)
      return
    } catch {
      // 旧版 Cordis 回落到 dispose 事件
    }
  }
  if (typeof ctx?.on === 'function') {
    try {
      ctx.on('dispose', stop)
    } catch {
      // 监听器注册失败时仍返回 stop 供调用方释放
    }
  }
}

function mountTool(ctx, agent, origin, locale) {
  const mount = (sub) => {
    try {
      const d = registerTool(sub, agent, origin, locale ? () => locale.get() : undefined)
      if (typeof d !== 'function') return
      if (typeof sub.effect === 'function') sub.effect(() => d)
      else if (typeof sub.on === 'function') sub.on('dispose', d)
    } catch (err) {
      // 工具注册失败不影响远程访问与降级提示
    }
  }
  if (typeof ctx.inject === 'function') {
    try {
      ctx.inject(['tools'], mount)
      return
    } catch {
      // 回落到直接读取
    }
  }
  if (ctx.tools) mount(ctx)
}

// 语言来源：优先 DSH Host settings 里的 locale.preference（设置 → 通用 → 语言），
// 其次使用浏览器请求头上报的当前页面语言，最后回退中文以兼容旧版插件行为。
function createLocaleSource(ctx) {
  let observed = null
  let cachedPref = null
  let cachedAt = 0
  function readPreference() {
    const now = Date.now()
    if (now - cachedAt < 5000) return cachedPref
    cachedAt = now
    cachedPref = null
    try {
      const settings = typeof ctx?.get === 'function' ? ctx.get('settings') : ctx?.settings
      if (!settings || typeof settings.describe !== 'function') return null
      const rows = settings.describe() || []
      for (const row of rows) {
        if (row && row.ns === 'locale') {
          const pref = row.value && row.value.preference
          if (typeof pref === 'string' && pref.trim()) {
            cachedPref = normalizeLocale(pref)
            break
          }
        }
      }
    } catch {
      cachedPref = null
    }
    return cachedPref
  }
  return {
    observe(value) {
      if (typeof value === 'string' && value.trim()) observed = normalizeLocale(value)
    },
    get() {
      return readPreference() || observed || 'zh'
    },
  }
}

function registerManagementRoute(ctx, handler, disposers, log) {
  if (typeof ctx?.webServer?.register !== 'function') return false
  try {
    const dispose = ctx.webServer.register({
      kind: 'prefix',
      path: LOCAL_ONLY_PREFIX,
      // DSH 0.3 起路由默认要求已认证 Peer；本页由插件自己的 ownerRejection 校验本机主人，
      // 这里与 0.2 保持一致，避免 0.2 没有 auth 字段、0.3 又叠加一层路由认证。
      auth: 'anonymous',
      handler: (req, res) =>
        Promise.resolve()
          .then(() => handler(req, res))
          .catch((err) => {
            log.warn?.(`management page failed: ${err && err.message}`)
            if (!res.headersSent) res.writeHead(500)
            res.end()
          }),
    })
    if (typeof dispose === 'function') disposers.push(dispose)
    return true
  } catch (err) {
    log.warn?.(`management route unavailable: ${err && err.message}`)
    return false
  }
}

function degradedAgent(compat, config, origin) {
  const unavailable = () => Promise.reject(Object.assign(new Error('插件与当前 DSH 不兼容，相关操作已暂停'), { status: 503, code: 'PLUGIN_UNAVAILABLE' }))
  const baseApi = typeof config?.apiBase === 'string' && config.apiBase.trim() ? config.apiBase.trim() : (process.env.UUMIT_API_BASE || 'https://api.uumit.com')
  return {
    status() {
      return {
        state: 'unavailable',
        revoked: false,
        plugin_version: VERSION,
        api_base: baseApi,
        web_base: null,
        dsh_origin: (() => { try { return origin ? origin() : null } catch { return null } })(),
        pairing: null,
        device: null,
        service: null,
        paused: false,
        tunnel: null,
        issue: compat.reason || 'incompatible',
        last_error: null,
        compat: publicCompat(compat),
      }
    },
    service: () => null,
    rule: () => null,
    api: {},
    startPairing: unavailable,
    cancelPairing() {},
    pairWithCode: unavailable,
    clientDownload: unavailable,
    recordClientEvent() {
      return false
    },
    unpair: unavailable,
    goOnline: unavailable,
    refreshConfig: unavailable,
    async retryRegisterService() {
      return this.status()
    },
    async reportStatus() {},
    stop() {},
  }
}

function mountDegraded(ctx, config, compat, log) {
  const disposers = []
  const origin = () => safeOrigin(ctx)
  const agent = degradedAgent(compat, config, origin)
  const locale = createLocaleSource(ctx)
  const handler = createManagementHandler({ agent, connection: managementConnection(ctx), log, locale })
  registerManagementRoute(ctx, handler, disposers, log)
  mountTool(ctx, agent, origin, locale)
  log.warn?.(`UUMit remote access degraded: host ${compat.host_kind} dsh ${compat.dsh_version}; missing ${compat.missing.join(', ') || compat.reason}`)
  let stopped = false
  const stop = () => {
    if (stopped) return
    stopped = true
    disposeAll(disposers)
  }
  onDispose(ctx, stop)
  return stop
}

function mountFull(ctx, config, compat, log) {
  const disposers = []
  const origin = () => ctx.webServer.getOrigin()
  const store = new Store(config.home || defaultHome())
  const innerAuth = new InnerAuth(ctx.connection, origin, { ctx })
  const proxy = new LoopbackProxy({ origin, innerAuth, log })
  const tunnelServer = createTunnelServer(proxy, log)
  const agent = new RemoteAgent({
    store,
    dshOrigin: origin,
    version: VERSION,
    config,
    log,
    hostKind: compat.host_kind,
    dshVersion: compat.dsh_version,
    compat: publicCompat(compat),
    onWorkConn: (stream, rule) => tunnelServer.accept(stream, rule),
  })

  const locale = createLocaleSource(ctx)
  const handler = createManagementHandler({ agent, connection: managementConnection(ctx), log, locale })
  registerManagementRoute(ctx, handler, disposers, log)
  mountTool(ctx, agent, origin, locale)

  agent.init().catch((err) => log.warn?.(`remote access start failed: ${err && err.message}`))
  try {
    log.info?.(`UUMit remote access ready: ${origin()}${LOCAL_ONLY_PREFIX}/ (${compat.host_kind}, DSH ${compat.dsh_version})`)
  } catch {
    // 监听地址尚不可用
  }

  let stopped = false
  const stop = () => {
    if (stopped) return
    stopped = true
    try {
      agent.stop()
    } catch {
      // 已释放
    }
    try {
      proxy.close()
    } catch {
      // 已关闭
    }
    try {
      tunnelServer.server.close()
    } catch {
      // 已关闭
    }
    disposeAll(disposers)
  }
  onDispose(ctx, stop)
  return stop
}

export function apply(ctx, config = {}) {
  const log = loggerOf(ctx)
  const host = detectHost(ctx)
  if (dshNeedsDirectoryPickerTakeover(host)) installDirectoryPickerTakeover(ctx, log)
  const capabilities = probeCapabilities(ctx)
  const compat = evaluateCompatibility({ pkg: PACKAGE, host, capabilities })
  if (compat.level !== 'ok') return mountDegraded(ctx, config, compat, log)

  try {
    return mountFull(ctx, config, compat, log)
  } catch (err) {
    log.warn?.(`plugin initialization failed, falling back to degraded mode: ${err && err.message}`)
    return mountDegraded(ctx, config, { ...compat, level: 'degraded', reason: 'init-failed', missing: [...compat.missing, `init:${err && err.message ? err.message : String(err)}`] }, log)
  }
}
