// 插件界面行为埋点：复用平台已有连接器事件接口写入 client_events。
// 只上报白名单事件与低基数属性，异步批量发送，失败不影响界面与下载。
import { randomUUID as defaultUUID } from 'node:crypto'
import { reportedArch, reportedOS } from './device.js'

/** 服务端事件白名单中本插件使用的事件及允许属性（与服务端 telemetry/events.py 对齐）。 */
export const PLUGIN_EVENT_PROPS = Object.freeze({
  'ui.action': Object.freeze(['page', 'action', 'target', 'ok', 'method']),
  'agent_address.download_clicked': Object.freeze(['platform', 'version', 'recommended', 'ch']),
  'agent_address.download_redirected': Object.freeze(['platform', 'url_host']),
  // 全流程生命周期埋点：安装启用 → 配对 → 隧道上线 → 服务登记
  'plugin.started': Object.freeze(['plugin_version', 'host_kind', 'dsh_version', 'node_version', 'os', 'first_run']),
  'plugin.entry_clicked': Object.freeze(['panel_state', 'trigger']),
  'plugin.panel_opened': Object.freeze(['panel_state', 'entry']),
  'plugin.panel_state_changed': Object.freeze(['from_state', 'to_state', 'entry']),
  'plugin.panel_closed': Object.freeze(['duration_ms', 'panel_state', 'entry', 'reason']),
  'pairing.started': Object.freeze(['pairing_kind', 'entry']),
  'pairing.qr_shown': Object.freeze(['expires_in']),
  'pairing.regenerate_clicked': Object.freeze(['source']),
  'pairing.browser_login_clicked': Object.freeze(['source']),
  'pairing.approved': Object.freeze(['duration_ms', 'pairing_kind']),
  'pairing.denied': Object.freeze(['reason', 'pairing_kind']),
  'pairing.expired': Object.freeze(['reason', 'pairing_kind']),
  'plugin.tunnel_connected': Object.freeze(['connect_ms', 'transport', 'entry']),
  'service.registered': Object.freeze(['ok', 'error_code', 'duration_ms']),
  'service.retry_clicked': Object.freeze(['issue']),
  'plugin.connected_guide_shown': Object.freeze(['has_url']),
  'plugin.connected_guide_clicked': Object.freeze(['target']),
})

const MAX_QUEUE = 200
const MAX_BATCH = 100
const MAX_EVENT_AGE_MS = 6 * 24 * 60 * 60 * 1000
const DEFAULT_FLUSH_DELAY_MS = 800
const DEFAULT_RETRY_DELAY_MS = 30_000

// 只重试临时拒收或缺少确认的项。旧接口仅返回新增数时不能猜哪些项已经写入，
// 按原事件号重投，由服务端幂等去重。格式、权限类拒绝不重投。
export function retryIndexes(reply, size) {
  const rejected = new Map()
  for (const item of Array.isArray(reply?.rejected) ? reply.rejected : []) {
    if (Number.isInteger(item?.index) && item.index >= 0 && item.index < size) rejected.set(item.index, item.reason)
  }
  const incomplete = !Number.isInteger(reply?.accepted) || reply.accepted !== size - rejected.size
  const retry = []
  for (let i = 0; i < size; i++) {
    if (rejected.has(i) ? rejected.get(i) === 'journey_unavailable' : incomplete) retry.push(i)
  }
  return retry
}

function shortText(value, max = 120) {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : undefined
}

function cleanValue(value) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (typeof value === 'string') return shortText(value, 120)
  return undefined
}

/** 过滤属性：只保留该事件声明的键和基础类型值，避免把链接、令牌等写进埋点。 */
export function sanitizeEventProps(event, properties) {
  const allowed = PLUGIN_EVENT_PROPS[event]
  const out = {}
  if (!allowed || !properties || typeof properties !== 'object' || Array.isArray(properties)) return out
  for (const key of allowed) {
    if (!Object.prototype.hasOwnProperty.call(properties, key)) continue
    const value = cleanValue(properties[key])
    if (value !== undefined) out[key] = value
  }
  return out
}

export class ClientEvents {
  constructor({ store, version = '', post, log = {}, now = Date.now, randomUUID = defaultUUID, anonymousId = '', flushDelayMs = DEFAULT_FLUSH_DELAY_MS, retryDelayMs = DEFAULT_RETRY_DELAY_MS } = {}) {
    this.store = store
    this.version = version
    this.post = post
    this.log = log
    this.now = now
    this.uuid = randomUUID
    this.anonymousId = shortText(anonymousId, 64) || ''
    this.flushDelayMs = flushDelayMs
    this.retryDelayMs = retryDelayMs
    this.sessionId = randomUUID()
    this.queue = this.restore()
    this.timer = null
    this.flushing = null
    this.stopped = false
    this.attempts = new WeakMap()
    this.unconfirmed = 0
  }

  restore() {
    try {
      const list = this.store && typeof this.store.readJSON === 'function' ? this.store.readJSON('telemetryQueue') : null
      if (!Array.isArray(list)) return []
      return list.filter((ev) => ev && typeof ev === 'object' && typeof ev.event === 'string' && typeof ev.event_id === 'string').slice(-MAX_QUEUE)
    } catch {
      return []
    }
  }

  persist() {
    try {
      if (!this.store) return
      if (this.queue.length) this.store.writeJSON('telemetryQueue', this.queue)
      else if (typeof this.store.remove === 'function') this.store.remove('telemetryQueue')
    } catch (err) {
      this.log.warn?.(`client events persist failed: ${err && err.message ? err.message : String(err)}`)
    }
  }

  prune() {
    const cutoff = this.now() - MAX_EVENT_AGE_MS
    const fresh = this.queue.filter((ev) => {
      const at = Date.parse(ev && ev.occurred_at)
      return !Number.isFinite(at) || at >= cutoff
    })
    if (fresh.length !== this.queue.length) {
      this.queue = fresh
      this.persist()
    }
  }

  schedule(ms) {
    if (this.stopped || this.timer) return
    this.timer = setTimeout(() => {
      this.timer = null
      void this.flush()
    }, Math.max(0, ms))
    this.timer.unref?.()
  }

  flushSoon(ms = 0) {
    this.schedule(ms)
  }

  /**
   * 记录一条界面事件；event 不在白名单时忽略。
   * @param {string} event
   * @param {{page?: string, sessionId?: string, session_id?: string, properties?: object}} [opts]
   */
  record(event, opts = {}) {
    if (!PLUGIN_EVENT_PROPS[event]) return null
    const sessionId = shortText(opts.sessionId || opts.session_id, 64) || this.sessionId
    const eventId = this.uuid()
    const entry = {
      event_id: eventId,
      event,
      occurred_at: new Date(this.now()).toISOString(),
      session_id: sessionId,
      platform: reportedOS(),
      arch: reportedArch(),
      app_version: this.version,
      connector_version: this.version,
      properties: sanitizeEventProps(event, opts.properties),
    }
    if (this.anonymousId) entry.anonymous_id = this.anonymousId
    const page = shortText(opts.page, 64)
    if (page) entry.page = page
    this.queue.push(entry)
    if (this.queue.length > MAX_QUEUE) this.queue = this.queue.slice(-MAX_QUEUE)
    this.persist()
    this.schedule(this.flushDelayMs)
    return entry
  }

  async flush() {
    if (this.flushing) return this.flushing
    this.prune()
    if (!this.queue.length) return { accepted: 0 }
    const batch = this.queue.slice(0, MAX_BATCH)
    this.flushing = (async () => {
      try {
        if (typeof this.post !== 'function') throw new Error('event sender unavailable')
        const result = await this.post(batch)
        const retry = new Set(Array.isArray(result?.retry) ? result.retry : retryIndexes(result, batch.length))
        const done = new Set()
        let waiting = false
        batch.forEach((item, i) => {
          if (retry.has(i)) {
            const attempts = this.attempts.get(item) || 0
            if (attempts < 2) {
              this.attempts.set(item, attempts + 1)
              waiting = true
              return
            }
            this.unconfirmed++
          }
          done.add(item)
        })
        // 发送期间可能追加或淘汰队首项，不能按原批次长度截断新队列。
        this.queue = this.queue.filter((item) => !done.has(item))
        this.persist()
        if (this.queue.length) this.schedule(waiting ? this.retryDelayMs : this.flushDelayMs)
        return result || { accepted: 0, error: true }
      } catch (err) {
        this.log.warn?.(`client events report failed: ${err && err.message ? err.message : String(err)}`)
        this.persist()
        this.schedule(this.retryDelayMs)
        return { accepted: 0, error: true }
      } finally {
        this.flushing = null
      }
    })()
    return this.flushing
  }

  stop() {
    this.stopped = true
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }
}
