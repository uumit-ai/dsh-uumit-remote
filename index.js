// UUMit 远程访问 DSH 纯插件：插件在 DSH 进程内连上 UUMit 通道，
// 把 DSH 自己的网页登记为应用。浏览器端（client.js）在侧栏底部放入口，主人在 DSH 页面内的面板里连接、选择谁能用、邀请与授权。
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { RemoteAgent } from './src/agent.js'
import { Store, defaultHome } from './src/control/store.js'
import { InnerAuth } from './src/proxy/inner-auth.js'
import { LoopbackProxy, createTunnelServer } from './src/proxy/loopback.js'
import { LOCAL_ONLY_PREFIX } from './src/proxy/gate.js'
import { createManagementHandler } from './src/ui/routes.js'
import { registerTool } from './src/tool.js'

const here = dirname(fileURLToPath(import.meta.url))
export const VERSION = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8')).version

export const name = 'uumit-remote'
// cordis 的 inject 只有必需服务；Agent 工具在 tools 服务可用时经 ctx.inject 挂载，缺失时不影响插件启动
export const inject = ['webServer', 'connection']

// 目录选择器接管：补丁禁用了宿主自带的选择器（桌面版是原生/auto 后端），浏览后端条目以
// `inject: [uumitRemotePickerGate]` 等本服务放行。只在旧选择器真正注销之后才提供，
// 否则实时启用时两个后端并发注册，cordis 会报 “service has been registered”，整次安装失败。
const PICKER_GATE = 'uumitRemotePickerGate'

function releasePickerGate(ctx, log) {
  if (typeof ctx.get !== 'function' || typeof ctx.provide !== 'function') return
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

// DSH 0.3 的 connection.admit() 内部会读取 connection.authentication，cordis 要求调用方上下文
// 声明该依赖；0.2 没有这个服务，所以用子上下文可选注入：有则拿到可调用 admit 的 connection 代理，
// 没有则继续走 0.2 的 requestRejection。
function managementConnection(ctx) {
  let connection = ctx.connection
  if (typeof ctx.inject === 'function') {
    try {
      ctx.inject(['connection.authentication'], (sub) => {
        connection = sub.connection
        if (typeof sub.on === 'function') {
          sub.on('dispose', () => {
            connection = ctx.connection
          })
        }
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

export function apply(ctx, config = {}) {
  const log = loggerOf(ctx)
  releasePickerGate(ctx, log)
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
    onWorkConn: (stream, rule) => tunnelServer.accept(stream, rule),
  })

  const disposers = []
  const handler = createManagementHandler({ agent, connection: managementConnection(ctx), log })
  disposers.push(
    ctx.webServer.register({
      kind: 'prefix',
      path: LOCAL_ONLY_PREFIX,
      // DSH 0.3 起路由默认要求已认证 Peer；本页由插件自己的 ownerRejection 校验本机主人，
      // 这里与 0.2 保持一致，避免 0.2 没有 auth 字段、0.3 又叠加一层路由认证。
      auth: 'anonymous',
      handler: (req, res) =>
        handler(req, res).catch((err) => {
          log.warn?.(`management page failed: ${err && err.message}`)
          if (!res.headersSent) res.writeHead(500)
          res.end()
        }),
    }),
  )

  const mountTool = (sub) => {
    try {
      const d = registerTool(sub, agent, origin)
      if (typeof d === 'function' && typeof sub.on === 'function') sub.on('dispose', d)
    } catch (err) {
      log.warn?.(`tool registration skipped: ${err && err.message}`)
    }
  }
  if (typeof ctx.inject === 'function') ctx.inject(['tools'], mountTool)
  else if (ctx.tools) mountTool(ctx)

  agent.init().catch((err) => log.warn?.(`remote access start failed: ${err && err.message}`))
  try {
    log.info?.(`UUMit remote access ready: ${origin()}${LOCAL_ONLY_PREFIX}/`)
  } catch {
    // 监听地址尚不可用
  }

  let stopped = false
  const stop = () => {
    if (stopped) return
    stopped = true
    agent.stop()
    proxy.close()
    tunnelServer.server.close()
    for (const d of disposers.splice(0)) {
      try {
        d()
      } catch {
        // 已随上下文释放
      }
    }
  }
  if (typeof ctx.on === 'function') ctx.on('dispose', stop)
  return stop
}
