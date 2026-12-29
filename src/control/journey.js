// 固定开启。批次不走持久化旧队列，避免切换设备后转交给新账号。
import { AsyncLocalStorage } from 'node:async_hooks'

const context = new AsyncLocalStorage()
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const validId = (value) => typeof value === 'string' && UUID.test(value)
const words = (names) => new Set(names.trim().split(/\s+/))
const pages = words('unpaired pairing paired unavailable blocked share download')
const actions = words(`
  invite_days invite_uses member_contact
  service_retry connected_guide connected_copy connected_open connected_dismiss download_failure download_repeat
  panel panel_sidebar panel_guide panel_close guide_dismiss pair_start pair_open pair_cancel pair_refresh pair_complete
  unpair reconnect tunnel service open_remote open_device copy_address copy_link
  manage_address manage_devices manage_web help diagnostics details
  share_open share_close share_retry share_background share_copy_link share_copy_text
  share_save share_load invite_create invite_revoke invite_copy member_search
  grant_create grant_revoke exposure_public exposure_private exposure_disabled
  exposure_granted management confirm cancel
  download_open download_close download_retry download_recommended download_other
  download_fallback download_load promo_view promo_dismiss
  update_start update_open update_dismiss update_notes update_close
  footer_about footer_site footer_github status
`)
const stages = words('visible click focus response clipboard stream confirmation device access transport poster update dialog')
const results = words('shown requested success failed pending cancelled timeout unknown unavailable online offline connecting paused active disabled closed self found empty')
const reasons = words('network invalid expired rejected conflict unavailable verification feature rate_limited unsupported blocked other none')

// 仅重建约定的字段，不透传请求体、页面地址、设备 ID 或原始错误。
function clean(item) {
  const p = item?.properties
  if (p?.consent !== true || !pages.has(item.page) || !actions.has(p.action) ||
    !stages.has(p.stage) || !results.has(p.result) || !reasons.has(p.reason) ||
    !Number.isSafeInteger(p.sequence) || p.sequence < 1 || p.sequence > 1000000 ||
    ![item.event_id, item.session_id, p.page_view_id, p.action_id, p.trace_id].every(validId)) return null
  const event = p.stage === 'visible' ? 'dsh.page_view' : p.stage === 'click' || p.stage === 'focus' ? 'dsh.action' : 'dsh.result'
  if (item.event !== event || typeof item.occurred_at !== 'string' || !Number.isFinite(Date.parse(item.occurred_at))) return null
  return {
    event, event_id: item.event_id, session_id: item.session_id,
    occurred_at: new Date(item.occurred_at).toISOString(), page: item.page,
    properties: {
      action: p.action, stage: p.stage, result: p.result, reason: p.reason,
      page_view_id: p.page_view_id, action_id: p.action_id, trace_id: p.trace_id,
      sequence: p.sequence, consent: true,
      ...(Number.isSafeInteger(p.duration_ms) && p.duration_ms >= 0 && p.duration_ms < 86400000 ? { duration_ms: p.duration_ms } : {}),
      ...(['panel', 'standalone'].includes(p.entry) ? { entry: p.entry } : {}),
      ...(['pagehide', 'unmount', 'button', 'mask', 'escape'].includes(p.method) ? { method: p.method } : {}),
      ...(['macos', 'macos_intel', 'windows', 'linux', 'linux_arm64', 'docker'].includes(p.platform) ? { platform: p.platform } : {}),
    },
  }
}

export function reportJourney(agent, body) {
  const device = agent.status()?.device
  const source = agent.events
  // 未绑定时留存的操作可以在同一会话完成绑定后匿名补发，不得提升归属。
  const anonymous = body.device_id === ''
  if (!source || source.stopped || (!anonymous && (!device?.device_id || device.device_id !== body.device_id)) ||
      !Array.isArray(body.events) || !body.events.length || body.events.length > 20) {
    return { accepted: 0 }
  }
  const events = body.events.map(clean)
    .filter((event) => event && event.session_id === source.sessionId)
    .map((event) => ({ ...event, anonymous_id: source.anonymousId }))
  if (!events.length) return { accepted: 0 }
  return anonymous ? agent.api.reportPluginEvents(events) : agent.api.reportEvents(events)
}

// 并发本机动作独立关联，不向下载服务、后台心跳、轮询任务或收集请求附带关联号。
export function withJourney(headers, action) {
  const [surface, session, operation, extra] = String(headers['x-uumit-journey'] || '').split('.')
  const trace = headers['x-trace-id']
  if (surface !== 'dsh' || extra !== undefined || ![session, operation, trace].every(validId)) return action()
  const scope = { session, operation, trace, active: true }
  return context.run(scope, async () => {
    try {
      return await action()
    } finally {
      scope.active = false
    }
  })
}

export function journeyHeaders(call) {
  const scope = context.getStore()
  if (!scope?.active || !call.auth) return {}
  const register = call.method === 'POST' && /^\/api\/v1\/agent-address\/handles\/[^/]+\/services$/.test(call.fullPath || '')
  if (!register && !(call.path?.startsWith('/desktop/') || call.path === '/unpair')) return {}
  return { 'X-UUMit-Journey': 'dsh.' + scope.session + '.' + scope.operation, 'X-Trace-Id': scope.trace }
}
