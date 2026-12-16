// 平台下发的插件更新/兼容提示规范化；字段全部可选，旧平台不下发时返回 null，不打扰用户。
const STATES = new Set(['ok', 'update_available', 'update_required', 'unsupported'])

export function normalizePluginUpdate(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const declared = STATES.has(raw.state)
  const state = declared ? raw.state : 'update_available'
  const latest = typeof raw.latest === 'string' && raw.latest.trim() ? raw.latest.trim() : null
  const latestCompatible = typeof raw.latest_compatible === 'string' && raw.latest_compatible.trim() ? raw.latest_compatible.trim() : null
  const minSupported = typeof raw.min_supported === 'string' && raw.min_supported.trim() ? raw.min_supported.trim() : null
  const message = typeof raw.message === 'string' && raw.message.trim() ? raw.message.trim() : ''
  const target = latestCompatible || latest
  if (!declared && !target && !minSupported && !message) return null
  if (state === 'ok' && !target && !message) return null
  return {
    state,
    current: typeof raw.current === 'string' && raw.current.trim() ? raw.current.trim() : null,
    latest,
    latest_compatible: latestCompatible,
    min_supported: minSupported,
    target_version: target || minSupported || null,
    host_kind: typeof raw.host_kind === 'string' && raw.host_kind.trim() ? raw.host_kind.trim() : null,
    message: message || null,
    changelog_url: typeof raw.changelog_url === 'string' && raw.changelog_url.trim() ? raw.changelog_url.trim() : null,
    command: typeof raw.command === 'string' && raw.command.trim() ? raw.command.trim() : null,
    published_at: typeof raw.published_at === 'string' && raw.published_at.trim() ? raw.published_at.trim() : null,
    wait_seconds: Number.isFinite(Number(raw.wait_seconds)) && Number(raw.wait_seconds) > 0 ? Number(raw.wait_seconds) : 0,
  }
}
