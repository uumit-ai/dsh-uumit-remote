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

// 目录选择器接管：补丁禁用了宿主自带的选择器（桌面版是原生/auto 后端），浏览后端条目以
// `inject: [uumitRemotePickerGate]` 等本服务放行。只在旧选择器真正注销之后才提供，
// 否则实时启用时两个后端并发注册，cordis 会报 “service has been registered”，整次安装失败。
const PICKER_GATE = 'uumitRemotePickerGate'
const PICKER_SURFACE_PACKAGE = '@deepseek-ai/dsh-client-ui-directory-picker-browse'

function releasePickerGate(ctx, log, onReady) {
  if (typeof ctx?.get !== 'function' || typeof ctx?.provide !== 'function') return
  const picker = () => {
    try {
      return ctx.get('directoryPicker')
    } catch {
      return undefined
    }
  }
  const open = () => {
    if (picker() !== undefined) return
    try {
      ctx.provide(PICKER_GATE, {})
    } catch (err) {
      log.warn?.(`directory picker gate not provided: ${err && err.message}`)
    }
    if (typeof onReady === 'function') {
      try {
        onReady()
      } catch (err) {
        log.warn?.(`directory picker surface setup failed: ${err && err.message}`)
      }
    }
  }
  if (picker() === undefined) {
    open()
    return
  }
  // 已有选择器：等它随补丁禁用而注销；之后仍可能有别的提供者，open 里再确认一次
  let opened = false
  let off
  const onService = (name, value) => {
    if (opened || name !== 'directoryPicker' || value !== undefined) return
    opened = true
    try {
      if (typeof off === 'function') off()
    } catch {
      // 监听器已随上下文释放
    }
    open()
  }
  if (typeof ctx.on === 'function') off = ctx.on('internal/service', onService)
}

function hasPickerSurfaceEntry(loader) {
  try {
    if (!loader || typeof loader.entries !== 'function') return false
    for (const entry of loader.entries()) {
      if (!entry || entry.disabled) continue
      if (entry.options && entry.options.name === PICKER_SURFACE_PACKAGE) return true
    }
  } catch {
    // 条目列表不可读时按不存在处理
  }
  return false
}

// DSH 0.2 没有常驻的目录选择器 surface 行（原本由 directory-picker-auto 动态挂载）。
// 插件禁用 auto 后，在旧 directoryPicker 注销时按需补挂浏览式 surface。
// DSH 0.3 的 web-app 补丁已始终加载该包，浏览器端由插件 client.js 负责目录流槽位桥接。
function installPickerSurface(ctx, log) {
  let started = false
  return function ensurePickerSurface() {
    if (started) return
    started = true
    let loader
    try {
      loader = typeof ctx?.get === 'function' ? ctx.get('loader') : ctx?.loader
    } catch {
      loader = undefined
    }
    if (!loader || typeof loader.create !== 'function') return
    if (hasPickerSurfaceEntry(loader)) return

    const mount = async () => {
      if (hasPickerSurfaceEntry(loader)) return
      const id = await loader.create({ name: PICKER_SURFACE_PACKAGE })
      const cleanup = async () => {
        try {
          const entry = typeof loader.resolve === 'function' ? loader.resolve(id) : undefined
          if (!entry) return
          const disposal = entry.fiber && typeof entry.fiber.dispose === 'function' ? entry.fiber.dispose() : undefined
          if (typeof loader.remove === 'function') loader.remove(id)
          if (disposal && typeof disposal.then === 'function') await disposal
        } catch {
          // 条目已随上下文释放
        }
      }
      try {
        const entry = typeof loader.resolve === 'function' ? loader.resolve(id) : undefined
        if (entry && entry.fiber && typeof entry.fiber.await === 'function') await entry.fiber.await()
      } catch (cause) {
        await cleanup()
        throw cause
      }
      return cleanup
    }

    if (typeof ctx.effect === 'function') {
      try {
        const task = ctx.effect(mount, 'uumit-remote: directory picker surface')
        if (task && typeof task.catch === 'function') {
          task.catch((err) => log.warn?.(`directory picker surface failed: ${err && err.message}`))
        }
      } catch (err) {
        log.warn?.(`directory picker surface skipped: ${err && err.message}`)
      }
      return
    }
    Promise.resolve().then(mount).catch((err) => log.warn?.(`directory picker surface failed: ${err && err.message}`))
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
    unpair: unavailable,
    goOnline: unavailable,
    refreshConfig: unavailable,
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
  const ensurePickerSurface = installPickerSurface(ctx, log)
  try {
    releasePickerGate(ctx, log, ensurePickerSurface)
  } catch (err) {
    log.warn?.(`directory picker gate skipped: ${err && err.message}`)
  }

  const host = detectHost(ctx)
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
