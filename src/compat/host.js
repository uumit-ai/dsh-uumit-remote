// 宿主识别：DSH Web/CLI 与桌面 App 使用同一套插件接口，但 runtime 版本和运行环境可能不同。
// 这里只读取本插件自己的包清单和宿主公开路径，不 import 任何宿主包。
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const PACKAGE = JSON.parse(readFileSync(join(here, '..', '..', 'package.json'), 'utf8'))
export const VERSION = PACKAGE.version

function readJSON(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

/** 桌面宿主启动时设置 DSH_PRIMARY_RUNTIME；它指向 primary-runtime 目录。 */
export function desktopRuntimeVersion(env = process.env) {
  const dir = String(env.DSH_PRIMARY_RUNTIME || '').trim()
  if (!dir) return null
  const runtime = readJSON(join(dir, 'runtime.json'))
  if (runtime && typeof runtime.desktopVersion === 'string' && runtime.desktopVersion.trim()) return runtime.desktopVersion.trim()
  return null
}

function versionFromPackageAt(file) {
  const pkg = readJSON(file)
  if (pkg && pkg.name === '@deepseek-ai/dsh' && typeof pkg.version === 'string' && pkg.version.trim()) return pkg.version.trim()
  return null
}

function versionFromRequire(baseFile) {
  try {
    const req = createRequire(baseFile)
    const file = req.resolve('@deepseek-ai/dsh/package.json')
    return versionFromPackageAt(file)
  } catch {
    return null
  }
}

/** 从 CLI 入口路径逐级向上寻找宿主 @deepseek-ai/dsh 的 package.json。 */
function versionFromArgv(argv) {
  const entry = argv && argv[1]
  if (!entry) return null
  // npm 全局命令通常是 bin/dsh 软链接，直接向上找会漏掉 lib/node_modules 下的宿主。
  try {
    const file = realpathSync(entry)
    if (file !== entry) {
      const version = versionFromEntry(file)
      if (version) return version
    }
  } catch {
    // 宿主可能使用虚拟入口，保留原路径的解析方式。
  }
  return versionFromEntry(entry)
}

function versionFromEntry(entry) {
  let dir = dirname(String(entry))
  for (let i = 0; i < 8; i++) {
    const pkg = readJSON(join(dir, 'package.json'))
    if (pkg && pkg.name === '@deepseek-ai/dsh' && typeof pkg.version === 'string' && pkg.version.trim()) return pkg.version.trim()
    const host = readJSON(join(dir, 'node_modules', '@deepseek-ai', 'dsh', 'package.json'))
    if (host && typeof host.version === 'string' && host.version.trim()) return host.version.trim()
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return null
}

/**
 * 识别当前加载插件的 DSH runtime 版本。
 * @param {{ctx?: object, env?: NodeJS.ProcessEnv, argv?: string[], baseFile?: string}} [opts]
 * @returns {string} 版本号；拿不到时返回 'unknown'（不据此阻止插件启动）
 */
export function detectDshVersion(opts = {}) {
  const env = opts.env || process.env
  const desktop = desktopRuntimeVersion(env)
  if (desktop) return desktop
  const fromBase = versionFromRequire(opts.baseFile || import.meta.url)
  if (fromBase) return fromBase
  const fromArgv = versionFromArgv(opts.argv || process.argv)
  if (fromArgv) return fromArgv
  return 'unknown'
}

/** 桌面宿主会提供 DSH_PRIMARY_RUNTIME，或提供 desktopFrameReceiver 服务。 */
export function detectHostKind(ctx, env = process.env) {
  if (String(env.DSH_PRIMARY_RUNTIME || '').trim()) return 'desktop'
  try {
    if (ctx && typeof ctx.get === 'function' && ctx.get('desktopFrameReceiver') != null) return 'desktop'
  } catch {
    // 服务不可读时按 Web 处理
  }
  return 'web'
}

export function detectHost(ctx, opts = {}) {
  const env = opts.env || process.env
  return {
    hostKind: detectHostKind(ctx, env),
    dshVersion: detectDshVersion({ ...opts, env, ctx }),
    nodeVersion: process.versions.node,
    pluginVersion: VERSION,
  }
}

/** 供测试与诊断：返回候选的 runtime.json 路径（存在才返回）。 */
export function desktopRuntimeFile(env = process.env) {
  const dir = String(env.DSH_PRIMARY_RUNTIME || '').trim()
  if (!dir) return null
  const file = join(dir, 'runtime.json')
  return existsSync(file) ? file : null
}
