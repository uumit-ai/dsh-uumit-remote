// 兼容性判定：宿主版本范围（下界）+ 运行时能力探测。
// 插件被宿主加载说明宿主已接受 engines.dsh；这里主要兜底宿主豁免/旧版本未执行检查/API 移除的情况。
import { PACKAGE } from './host.js'
import { satisfiesRange } from './semver.js'

/**
 * @param {{pkg?: object, host: {hostKind: string, dshVersion: string, nodeVersion: string, pluginVersion: string}, capabilities: {level: string, missing: string[]}}} o
 */
export function evaluateCompatibility({ pkg = PACKAGE, host, capabilities }) {
  const range = typeof pkg?.engines?.dsh === 'string' ? pkg.engines.dsh : ''
  const dshVersion = host?.dshVersion || 'unknown'
  const versionKnown = dshVersion !== 'unknown'
  const versionOk = !range || !versionKnown || satisfiesRange(dshVersion, range)
  const capabilityOk = capabilities?.level === 'ok'

  let level = 'ok'
  let reason = null
  if (!versionOk) {
    level = 'unsupported'
    reason = 'dsh-version'
  } else if (!capabilityOk) {
    level = 'degraded'
    reason = 'missing-capabilities'
  }

  return {
    level,
    reason,
    host_kind: host?.hostKind || 'web',
    dsh_version: dshVersion,
    dsh_version_known: versionKnown,
    node_version: host?.nodeVersion || process.versions.node,
    plugin_version: host?.pluginVersion || PACKAGE.version,
    requirements: {
      engines_dsh: range || null,
      node: typeof pkg?.engines?.node === 'string' ? pkg.engines.node : null,
    },
    missing: compatibilityMissing(capabilities),
  }
}

function compatibilityMissing(capabilities) {
  return Array.isArray(capabilities?.missing) ? [...capabilities.missing] : []
}

/** 给管理页/工具返回的精简兼容状态。 */
export function publicCompat(compat) {
  if (!compat || typeof compat !== 'object') return null
  return {
    level: compat.level,
    reason: compat.reason || null,
    host_kind: compat.host_kind,
    dsh_version: compat.dsh_version,
    dsh_version_known: !!compat.dsh_version_known,
    plugin_version: compat.plugin_version,
    node_version: compat.node_version,
    requirements: compat.requirements || {},
    missing: Array.isArray(compat.missing) ? [...compat.missing] : [],
  }
}
