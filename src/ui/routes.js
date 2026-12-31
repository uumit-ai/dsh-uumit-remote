// 本机管理页 /uumit-remote/：只应答本机主人。经通道到达的请求在转发前已被拦截（gate.isLocalOnlyPath），
// 这里再校验一遍：回环连接、回环 Host、DSH 浏览器凭据、无远程标记；写操作另需自定义请求头防跨站。
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LOCAL_ONLY_PREFIX, REMOTE_MARKER_HEADER } from '../proxy/gate.js'
import { describeError } from '../agent.js'
import { reportJourney, withJourney } from '../control/journey.js'
import { localRenameIdeas } from '../control/device.js'
import { DOWNLOAD_FALLBACK_URL, DOWNLOAD_PLATFORMS, streamDownload } from '../control/download.js'
import { localeFromAcceptLanguage, makeT } from '../i18n.js'
import { qrMatrix, qrSvgDataUrl } from '../share/qr.js'
import { normalizePosterBackgrounds, posterBackgroundIdValid } from '../share/poster.js'
import { simplifyInviteUrl } from '../share/invite.js'
import { createModelCatalogCache, modelGatewayBaseURL } from '../models.js'

const here = dirname(fileURLToPath(import.meta.url))
const MAX_BODY_BYTES = 16 * 1024
const TIERS = new Set(['disabled', 'private', 'granted', 'public'])
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DOWNLOAD_TOKEN_RE = /^[A-Za-z0-9_-]{8,64}$/
const DOWNLOAD_STATUS_TTL_MS = 10 * 60 * 1000
const DOWNLOAD_STATUS_MAX = 50
const PKG_ROOT = join(here, '..', '..')
const STATIC = {
  '/': [join(here, 'static', 'index.html'), 'text/html; charset=utf-8'],
  '/standalone.js': [join(here, 'static', 'standalone.js'), 'text/javascript; charset=utf-8'],
  '/standalone.css': [join(here, 'static', 'standalone.css'), 'text/css; charset=utf-8'],
  // 与 DSH 浏览器端同一份代码（dsh.client 的 ./client 导出）
  '/client.js': [join(PKG_ROOT, 'client.js'), 'text/javascript; charset=utf-8'],
  // 已连接首屏插画：本地打包，独立兜底页 CSP 只允许 self/data
  '/app-download.svg': [join(PKG_ROOT, 'assets', 'app-download.svg'), 'image/svg+xml'],
  '/hero-device.png': [join(PKG_ROOT, 'assets', 'hero-device.png'), 'image/png'],
  '/promo-arrow.png': [join(PKG_ROOT, 'assets', 'promo-arrow.png'), 'image/png'],
  '/invite-mascot.webp': [join(PKG_ROOT, 'assets', 'invite-mascot.webp'), 'image/webp'],
  '/checkin-mascot.webp': [join(PKG_ROOT, 'assets', 'checkin-mascot.webp'), 'image/webp'],
}
// client.js 运行时插入一个 <style> 元素，所以样式允许内联；脚本仍只允许同源文件
const PAGE_CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"

function isLoopbackAddress(addr) {
  if (!addr) return false
  const a = addr.replace(/^::ffff:/, '')
  return a === '::1' || /^127\.\d+\.\d+\.\d+$/.test(a)
}

function isLoopbackHostHeader(host) {
  if (!host) return false
  let u
  try {
    u = new URL(`http://${host}`)
  } catch {
    return false
  }
  const h = u.hostname.replace(/^\[|\]$/g, '')
  return h === 'localhost' || h === '::1' || /^127\.\d+\.\d+\.\d+$/.test(h)
}

/**
 * 本机主人判定；返回拒绝状态码或 0。
 * DSH 0.3 的 connection 服务用 admit(request) 返回 { rejection } / { peer }；
 * 0.2 用 requestRejection(request) 直接返回拒绝状态码，保留兼容。
 */
export function ownerRejection(req, connection) {
  if (req.headers[REMOTE_MARKER_HEADER] !== undefined) return 403
  if (!isLoopbackAddress(req.socket?.remoteAddress) || !isLoopbackHostHeader(req.headers.host)) return 403
  if (!connection) return 403
  let request
  try {
    request = {
      headers: req.headers,
      method: req.method,
      url: new URL(req.url || '/', 'http://local'),
      transport: 'http',
      ...(req.socket ? { socket: req.socket } : {}),
    }
  } catch {
    return 403
  }
  try {
    if (typeof connection.admit === 'function') {
      const admission = connection.admit(request)
      if (!admission || typeof admission !== 'object') return 403
      if (Object.prototype.hasOwnProperty.call(admission, 'rejection')) {
        return typeof admission.rejection === 'number' ? admission.rejection : 403
      }
      if (!admission.peer) return 401
      const kind = admission.peer.principal && admission.peer.principal.kind
      return kind === undefined || kind === 'owner' ? 0 : 403
    }
    if (typeof connection.requestRejection === 'function') {
      const rejection = connection.requestRejection(request)
      return rejection === undefined ? 0 : rejection
    }
  } catch {
    return 403
  }
  return 403
}

/** 写操作的跨站防护：自定义请求头 + 同源抓取元数据 + JSON。 */
export function writeRejection(req) {
  if (req.headers['x-uumit-remote-ui'] !== '1') return 403
  const site = req.headers['sec-fetch-site']
  if (site !== undefined && site !== 'same-origin') return 403
  if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return 415
  return 0
}

function readJSON(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (d) => {
      size += d.length
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('request body too large'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(d)
    })
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8')
      if (!text) return resolve({})
      try {
        const v = JSON.parse(text)
        resolve(v && typeof v === 'object' && !Array.isArray(v) ? v : {})
      } catch {
        reject(Object.assign(new Error('invalid json'), { status: 400 }))
      }
    })
    req.on('error', reject)
  })
}

function send(res, status, payload, extra = {}) {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': typeof payload === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
    ...extra,
  })
  res.end(body)
}

const ok = (res, data = null) => send(res, 200, { ok: true, data })
function fail(res, status, error) {
  send(res, status, { ok: false, error })
}

function apiStatus(err) {
  if (err && err.status) return err.status
  if (err && err.httpStatus >= 400 && err.httpStatus < 500) return err.httpStatus
  return 502
}

function requireService(agent) {
  const s = agent.service()
  if (!s) throw Object.assign(new Error('应用还没有登记到 UUMit'), { status: 409, code: 'SERVICE_NOT_REGISTERED' })
  return s.name
}

function unauthorizedPage(locale) {
  const t = makeT(locale)
  const title = t('page.unauthorizedTitle')
  return `<!doctype html><html lang="${locale === 'zh' ? 'zh-CN' : 'en'}"><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.5rem;line-height:1.6"><h1 style="font-size:1.25rem">${t('page.unauthorizedHeading')}</h1><p>${t('page.unauthorizedBody')}</p></body></html>`
}

/**
 * @param {object} o
 * @param {import('../agent.js').RemoteAgent} o.agent
 * @param {{admit?: Function, requestRejection?: Function}} o.connection
 * @param {object} [o.log]
 * @param {{observe?: Function, get?: Function}} [o.locale]
 */
export function createManagementHandler({ agent, connection, log = {}, locale: localeSource, downloadFile = streamDownload }) {
  const files = Object.fromEntries(Object.entries(STATIC).map(([p, [file, type]]) => [p, { body: readFileSync(file), type }]))
  const modelCatalog = createModelCatalogCache()
  // 下载流状态：前端点击下载时带一次性 token，轮询本机状态用于展示「下载完成/未完成」
  const downloadStatus = new Map()
  function recordDownloadStatus(token, status) {
    if (!token) return
    const now = Date.now()
    for (const [key, value] of downloadStatus) {
      if (now - value.at > DOWNLOAD_STATUS_TTL_MS) downloadStatus.delete(key)
    }
    while (downloadStatus.size >= DOWNLOAD_STATUS_MAX && !downloadStatus.has(token)) {
      const oldest = downloadStatus.keys().next().value
      if (oldest === undefined) break
      downloadStatus.delete(oldest)
    }
    downloadStatus.set(token, { status, at: now })
  }

  // 运营底图可能每张几百 KB；短时缓存避免每次打开分享弹窗都回源一遍上游。
  const backgroundCache = new Map()
  const BACKGROUND_CACHE_TTL_MS = 10 * 60 * 1000
  const BACKGROUND_CACHE_MAX = 12
  async function posterBackgroundImage(id) {
    const now = Date.now()
    const cached = backgroundCache.get(id)
    if (cached && now - cached.at < BACKGROUND_CACHE_TTL_MS) return cached
    const image = await agent.api.invitePosterBackgroundImage(id)
    const body = image && image.body ? Buffer.from(image.body) : null
    const contentType = String((image && image.contentType) || '').split(';')[0].trim().toLowerCase()
    if (!body || !body.length || !contentType.startsWith('image/')) {
      throw Object.assign(new Error('海报背景图不可用'), { httpStatus: 502 })
    }
    while (backgroundCache.size >= BACKGROUND_CACHE_MAX) backgroundCache.delete(backgroundCache.keys().next().value)
    const entry = { body, contentType, at: now }
    backgroundCache.set(id, entry)
    return entry
  }

  function requireBenefit() {
    const status = agent.status()
    if (status.state !== 'paired' || status.client_features?.dsh_model_market !== true) {
      throw Object.assign(new Error('当前未开放签到与模型广场'), { status: 403, code: 'FEATURE_REQUIRED' })
    }
    return status
  }

  async function withCurrentDevice(body, call, currentStatus = requireBenefit) {
    const pairedId = () => {
      const status = currentStatus()
      return status.state === 'paired' && status.device?.device_id
    }
    const deviceId = pairedId()
    if (!deviceId || body?.device_id !== deviceId) {
      throw Object.assign(new Error('绑定设备已变化，请刷新'), { status: 409, code: 'DEVICE_CHANGED' })
    }
    const result = await call()
    if (pairedId() !== deviceId) {
      throw Object.assign(new Error('绑定设备已变化，请刷新'), { status: 409, code: 'DEVICE_CHANGED' })
    }
    return result
  }

  // 建议只随本机管理页的状态返回，不写入设备配置、平台上报或工具输出。
  const renameIdeas = localRenameIdeas()
  const actions = {
    'GET /api/status': async () => {
      const status = agent.status()
      return status.state === 'paired' && status.service?.full_access
        ? { ...status, rename_ideas: renameIdeas }
        : status
    },
    // 从 Web 改名返回时只读取当前设备配置，不接管其他宿主的隧道。
    'POST /api/refresh-address': async (body) => {
      const current = agent.status()
      if (!current.device?.device_id || current.device.device_id !== body?.device_id || !current.service) {
        throw Object.assign(new Error('绑定设备已变化，请刷新'), { status: 409, code: 'DEVICE_CHANGED' })
      }
      await agent.refreshConfig()
      return { refreshed: true }
    },
    'GET /api/features': async () => {
      const status = agent.status()
      return {
        dsh_model_market: status?.client_features?.dsh_model_market === true,
      }
    },
    'GET /api/models': async (_body, url) => {
      const status = requireBenefit()
      const refresh = url && typeof url.searchParams?.get === 'function' && url.searchParams.get('refresh') === '1'
      const apiBase = status?.api_base || 'https://api.uumit.com'
      return {
        models: await modelCatalog.get(apiBase, { refresh }),
        usage: status.usage,
        device_id: status.device?.device_id,
        web_base: status?.web_base || null,
        model_gateway_url: modelGatewayBaseURL(apiBase),
      }
    },
    'POST /api/models/access': async (body) => {
      return withCurrentDevice(body, () => agent.api.desktopModelAccess())
    },
    'POST /api/models/key': async (body) => {
      if (typeof agent.api?.desktopModelKey !== 'function') {
        throw Object.assign(new Error('当前插件版本不支持领取模型 Key'), {
          status: 503,
          code: 'PLUGIN_UNAVAILABLE',
        })
      }
      return withCurrentDevice(body, () => agent.api.desktopModelKey())
    },
    'GET /api/account/profile': async () => {
      if (typeof agent.api?.desktopMe !== 'function') {
        throw Object.assign(new Error('当前插件版本不支持读取账号资料'), { status: 503, code: 'PLUGIN_UNAVAILABLE' })
      }
      return agent.api.desktopMe()
    },
    'POST /api/account/checkin': async (body) => {
      if (typeof agent.api?.desktopDailyCheckin !== 'function') {
        throw Object.assign(new Error('当前插件版本不支持每日签到'), { status: 503, code: 'PLUGIN_UNAVAILABLE' })
      }
      return withCurrentDevice(body, () => agent.api.desktopDailyCheckin())
    },
    'GET /api/account/wallet': async () => {
      requireBenefit()
      if (typeof agent.api?.desktopWalletSummary !== 'function') {
        throw Object.assign(new Error('当前插件版本不支持查询余额'), { status: 503, code: 'PLUGIN_UNAVAILABLE' })
      }
      return agent.api.desktopWalletSummary()
    },
    // 邀请和签到共用公开的兑换比例，不需要钱包权限，也不透传其他平台配置。
    'GET /api/reward-rate': async () => {
      const configs = await agent.api.publicConfigs()
      const rate = configs?.['currency.cash_to_ut_rate']
      return { cash_to_ut_rate: Number.isSafeInteger(rate) && rate > 0 ? rate : null }
    },
    'GET /api/client-download': async () => agent.clientDownload(),
    'POST /api/client-events': async (body) => {
      if (body.journey === true) return reportJourney(agent, body)
      if (typeof agent.recordClientEvent === 'function') agent.recordClientEvent(body)
      return null
    },
    'POST /api/pair/start': async () => agent.startPairing(),
    'POST /api/pair/code': async (body) => {
      await agent.pairWithCode(body.code)
      return agent.status()
    },
    'POST /api/pair/cancel': async () => {
      agent.cancelPairing()
      return agent.status()
    },
    'POST /api/retry-register': async () => {
      if (typeof agent.retryRegisterService === 'function') return agent.retryRegisterService()
      return agent.status()
    },
    'POST /api/unpair': async () => {
      await agent.unpair()
      return agent.status()
    },
    'POST /api/reconnect': async () => {
      // 手动点击刷新/「在此 DSH 连接」视为用户明确选择当前宿主接管活跃隧道
      await agent.goOnline({ takeOver: true })
      return agent.status()
    },
    'GET /api/management': async () => agent.api.desktopManagement(requireService(agent)),
    'GET /api/share-invite': async () => {
      const data = await agent.api.desktopUserInvite()
      if (!data || typeof data !== 'object' || !data.invite_url) return data
      // 海报、文案与复制按钮统一保留 DSH 邀请归因
      const simpleUrl = simplifyInviteUrl(data.invite_url, data.code)
      const invite = simpleUrl && simpleUrl !== data.invite_url ? { ...data, invite_url: simpleUrl } : data
      try {
        return { ...invite, qr: qrMatrix(String(invite.invite_url)) }
      } catch (err) {
        log.warn?.(`invite poster qr failed: ${err && err.message}`)
        return invite
      }
    },
    // 设备与游标只放在本机请求体中。平台按设备凭证查本人记录，与签到开关无关。
    'POST /api/share-invite/records': async (body) => {
      const cursor = typeof body.cursor === 'string' ? body.cursor : ''
      const page = await withCurrentDevice(body, () => agent.api.desktopInviteRecords(cursor), () => agent.status())
      if (!Array.isArray(page?.items)) throw new Error('邀请记录响应无效')
      return {
        items: page.items.map((row) => ({
          invitee_nickname: row.invitee_nickname,
          registered_at: row.registered_at,
          registration_reward_status: row.registration_reward_status,
          registration_reward_ut: row.registration_reward_status === 'issued' ? row.registration_reward_ut : null,
        })),
        next_cursor: page.has_more && typeof page.next_cursor === 'string' && page.next_cursor !== cursor ? page.next_cursor : null,
      }
    },
    'GET /api/share-poster/backgrounds': async () => normalizePosterBackgrounds(await agent.api.invitePosterBackgrounds()),
    'POST /api/exposure': async (body) => {
      const name = requireService(agent)
      if (!TIERS.has(body.tier)) throw Object.assign(new Error('tier'), { status: 422, code: 'VALIDATION_FAILED' })
      if (body.tier === 'public' && body.confirm !== true) throw Object.assign(new Error('选择「所有人」需要确认'), { status: 422, code: 'CONFIRMATION_REQUIRED' })
      const svc = await agent.api.desktopSetExposure(name, { tier: body.tier, confirm: body.tier === 'public' ? true : null, triggerReason: '在 DSH 本机管理页设置' })
      await agent.refreshConfig()
      return svc
    },
    'POST /api/members/lookup': async (body) => {
      const phone = String(body.phone || '').trim()
      if (phone.length < 5 || phone.length > 20) throw Object.assign(new Error('手机号格式不对'), { status: 422, code: 'VALIDATION_FAILED' })
      return agent.api.desktopLookupMember(requireService(agent), phone)
    },
    'POST /api/grants': async (body) => {
      if (!UUID_RE.test(String(body.user_id || ''))) throw Object.assign(new Error('user_id'), { status: 422, code: 'VALIDATION_FAILED' })
      const note = body.note ? String(body.note).slice(0, 200) : null
      return agent.api.desktopGrant(requireService(agent), { userId: body.user_id, expiresAt: body.expires_at || null, note })
    },
    'POST /api/grants/revoke': async (body) => {
      if (!UUID_RE.test(String(body.grant_id || ''))) throw Object.assign(new Error('grant_id'), { status: 422, code: 'VALIDATION_FAILED' })
      await agent.api.desktopRevokeGrant(requireService(agent), body.grant_id)
      return null
    },
    'POST /api/invites': async (body) => {
      const days = Number(body.expires_in_days)
      const uses = Number(body.max_uses)
      if (!Number.isInteger(days) || days < 1 || !Number.isInteger(uses) || uses < 1) throw Object.assign(new Error('邀请参数不对'), { status: 422, code: 'VALIDATION_FAILED' })
      const note = body.note ? String(body.note).slice(0, 200) : null
      const invite = await agent.api.desktopInvite(requireService(agent), { expiresInDays: days, maxUses: uses, note })
      // 邀请明文仅在创建时返回，编码失败也要保留原链接，避免重复创建。
      if (!invite?.invite_url) return invite
      try {
        return { ...invite, qr_data_url: qrSvgDataUrl(invite.invite_url) }
      } catch {
        log.warn?.('邀请二维码生成失败，保留邀请链接')
        return invite
      }
    },
    'POST /api/invites/revoke': async (body) => {
      if (!UUID_RE.test(String(body.invite_id || ''))) throw Object.assign(new Error('invite_id'), { status: 422, code: 'VALIDATION_FAILED' })
      await agent.api.desktopRevokeInvite(requireService(agent), body.invite_id)
      return null
    },
  }

  return async function handle(req, res) {
    const url = new URL(req.url, 'http://local')
    let sub = url.pathname.slice(LOCAL_ONLY_PREFIX.length)
    if (sub === '') {
      res.writeHead(308, { location: `${LOCAL_ONLY_PREFIX}/`, 'cache-control': 'no-store' })
      res.end()
      return
    }
    if (localeSource && typeof localeSource.observe === 'function') {
      const tag = req.headers['x-uumit-locale'] || localeFromAcceptLanguage(req.headers['accept-language'])
      if (tag) localeSource.observe(tag)
    }
    const pageLocale = localeSource && typeof localeSource.get === 'function'
      ? localeSource.get()
      : localeFromAcceptLanguage(req.headers['accept-language']) || 'zh'
    const rejected = ownerRejection(req, connection)
    if (rejected) {
      if (req.method === 'GET' && !sub.startsWith('/api/')) {
        res.writeHead(rejected === 401 ? 401 : 403, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': PAGE_CSP })
        res.end(unauthorizedPage(pageLocale))
        return
      }
      return fail(res, rejected, { error_code: 'LOCAL_OWNER_REQUIRED', message: '只能在这台电脑上、已打开 DSH 的浏览器里操作', data: null })
    }
    if (req.method === 'GET' && files[sub]) {
      const f = files[sub]
      res.writeHead(200, { 'content-type': f.type, 'cache-control': 'no-store', 'content-security-policy': PAGE_CSP, 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' })
      res.end(f.body)
      return
    }
    const backgroundMatch = req.method === 'GET' ? /^\/api\/share-poster\/background\/([^/]+)$/.exec(sub) : null
    if (backgroundMatch) {
      let backgroundId = ''
      try {
        backgroundId = decodeURIComponent(backgroundMatch[1])
      } catch {
        return fail(res, 422, { error_code: 'VALIDATION_FAILED', message: 'background id', data: null })
      }
      if (!posterBackgroundIdValid(backgroundId)) {
        return fail(res, 422, { error_code: 'VALIDATION_FAILED', message: 'background id', data: null })
      }
      try {
        const image = await posterBackgroundImage(backgroundId)
        res.writeHead(200, {
          'content-type': image.contentType,
          'content-length': String(image.body.length),
          'cache-control': 'private, max-age=3600',
          'x-content-type-options': 'nosniff',
          'referrer-policy': 'no-referrer',
        })
        res.end(image.body)
      } catch (err) {
        log.warn?.(`management GET ${sub} failed: ${err && err.message}`)
        return fail(res, apiStatus(err), describeError(err))
      }
      return
    }
    if (req.method === 'GET' && sub === '/api/client-download/status') {
      const token = String(url.searchParams.get('token') || '')
      if (!DOWNLOAD_TOKEN_RE.test(token)) {
        return fail(res, 422, { error_code: 'VALIDATION_FAILED', message: 'invalid download token', data: null })
      }
      const entry = downloadStatus.get(token)
      return ok(res, { status: entry ? entry.status : 'unknown' })
    }
    if (req.method === 'GET' && sub === '/api/client-download/file') {
      const platform = String(url.searchParams.get('platform') || '')
      const tokenRaw = String(url.searchParams.get('token') || '')
      const token = DOWNLOAD_TOKEN_RE.test(tokenRaw) ? tokenRaw : ''
      if (!DOWNLOAD_PLATFORMS.includes(platform)) {
        recordDownloadStatus(token, 'failed')
        return fail(res, 404, { error_code: 'DOWNLOAD_UNAVAILABLE', message: 'platform unavailable', data: null })
      }
      const safeFallback = (value) => (typeof value === 'string' && /^https:\/\//.test(value) ? value : DOWNLOAD_FALLBACK_URL)
      let info
      try {
        info = await agent.clientDownload()
      } catch (err) {
        log.warn?.(`client download info failed: ${err && err.message}`)
        recordDownloadStatus(token, 'failed')
        res.writeHead(302, { location: DOWNLOAD_FALLBACK_URL, 'cache-control': 'no-store' })
        res.end()
        return
      }
      const fallback = safeFallback(info && info.fallback_url)
      const target = info && info.urls ? info.urls[platform] : ''
      if (!target) {
        recordDownloadStatus(token, 'failed')
        res.writeHead(302, { location: fallback, 'cache-control': 'no-store' })
        res.end()
        return
      }
      recordDownloadStatus(token, 'downloading')
      try {
        const outcome = await downloadFile(target, req, res, { log, fallbackUrl: fallback })
        const okOutcome = !(outcome && outcome.ok === false)
        recordDownloadStatus(token, okOutcome ? 'completed' : 'failed')
        // 下载流状态只回给本机。界面在获准后用原点击关联，不单独上报未授权的下载。
      } catch (err) {
        recordDownloadStatus(token, 'failed')
        log.warn?.(`client download failed: ${err && err.message}`)
        if (!res.headersSent) {
          res.writeHead(302, { location: fallback, 'cache-control': 'no-store' })
          res.end()
        }
      }
      return
    }
    const action = actions[`${req.method} ${sub}`]
    if (!action) return fail(res, 404, { error_code: 'NOT_FOUND', message: 'not found', data: null })
    try {
      let body = {}
      if (req.method === 'POST') {
        const w = writeRejection(req)
        if (w) return fail(res, w, { error_code: 'LOCAL_OWNER_REQUIRED', message: '请求来源不被接受', data: null })
        body = await readJSON(req)
      }
      // 仅透传已获准且会话仍然匹配的操作，其他请求正常执行但不附带分析关联号。
      const session = agent.events?.sessionId
      const headers = session && req.headers['x-uumit-journey']?.startsWith('dsh.' + session + '.')
        ? req.headers : {}
      return ok(res, await withJourney(headers, () => action(body, url)))
    } catch (err) {
      if (err && err.code && !err.errorCode) return fail(res, err.status || 409, { error_code: err.code, message: err.message, data: null })
      log.warn?.(`management ${req.method} ${sub} failed: ${err && err.message}`)
      return fail(res, apiStatus(err), describeError(err))
    }
  }
}
