import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TunnelManager, classifyReason, nextDelay } from '../src/tunnel.js'
import { FrpRejectError } from '../src/frp/client.js'
import { RemoteAgent, productionWebBase, normalizeWebBase } from '../src/agent.js'
import { APIError } from '../src/control/api.js'
import { Store } from '../src/control/store.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function until(fn, ms = 2000) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    if (fn()) return
    await wait(5)
  }
  throw new Error('condition not met')
}

test('拒绝原因分类与退避', () => {
  assert.equal(classifyReason('device revoked'), 'revoked')
  assert.equal(classifyReason('plugin reject: device credential invalid'), 'revoked')
  assert.equal(classifyReason('wrong node'), 'wrong_node')
  assert.equal(classifyReason('service not published'), 'other')
  const mid = () => 0.5
  assert.equal(nextDelay(0, undefined, mid), 1000)
  assert.equal(nextDelay(3, undefined, mid), 8000)
  assert.equal(nextDelay(20, undefined, mid), 60000)
  assert.equal(nextDelay(0, undefined, () => 1), 1200)
  assert.equal(nextDelay(0, undefined, () => 0), 800)
})

class FakeSession extends EventEmitter {
  constructor(opts, behavior) {
    super()
    this.opts = opts
    this.behavior = behavior
    this.proxies = []
  }
  setProxies(p) {
    this.proxies = p
  }
  async start() {
    const b = this.behavior(this)
    if (b instanceof Error) {
      setImmediate(() => this.emit('close', b.message))
      throw b
    }
    return { runId: 'run-1' }
  }
  close(reason) {
    this.emit('close', reason)
  }
}

const desired = { nodeId: 'n1', serverAddr: 'frps.example', serverPort: 7443, tls: true, fallbackPort: 443, token: 't', user: 'u', deviceCredential: 'dvc', heartbeatIntervalMs: 10000, heartbeatTimeoutMs: 30000 }

test('通道：直连连续 3 次失败后改用 WSS 并记住', async () => {
  const modes = []
  const persisted = []
  const t = new TunnelManager({
    onWorkConn() {},
    random: () => 0,
    dial: async ({ mode }) => {
      modes.push(mode)
      if (mode !== 'wss') throw new Error('connect ECONNREFUSED')
      return new PassThrough()
    },
    sessionFactory: (o) => new FakeSession(o, () => null),
    persist: (p) => persisted.push(p),
  })
  // 测试里把退避缩短
  t._sleep = () => wait(1)
  t.configure(desired, [])
  await until(() => t.status().state === 'online')
  assert.deepEqual(modes, ['tls', 'tls', 'tls', 'wss'])
  assert.equal(t.status().transport, 'wss')
  assert.equal(persisted[0].transport, 'wss')
  t.stop()
})

test('通道：登录被拒为 device revoked 时停止并发出 revoked', async () => {
  let revoked = null
  let dials = 0
  const t = new TunnelManager({
    onWorkConn() {},
    dial: async () => {
      dials++
      return new PassThrough()
    },
    sessionFactory: (o) => new FakeSession(o, () => new FrpRejectError('device revoked', 'login')),
  })
  t._sleep = () => wait(1)
  t.on('revoked', (r) => (revoked = r))
  t.configure(desired, [])
  await until(() => revoked !== null)
  await wait(20)
  assert.equal(dials, 1)
  assert.equal(t.status().state, 'revoked')
})

test('通道：wrong node 发事件并退避重试；只改代理时不重连', async () => {
  let wrong = 0
  let n = 0
  const sessions = []
  const t = new TunnelManager({
    onWorkConn() {},
    dial: async () => new PassThrough(),
    sessionFactory: (o) => {
      const s = new FakeSession(o, () => (++n === 1 ? new FrpRejectError('wrong node', 'login') : null))
      sessions.push(s)
      return s
    },
  })
  t._sleep = () => wait(1)
  t.on('wrongNode', () => wrong++)
  t.configure(desired, [])
  await until(() => t.status().state === 'online')
  assert.equal(wrong, 1)
  const count = sessions.length
  t.configure(desired, [{ name: 'h--dsh', subdomain: 'h--dsh' }])
  assert.equal(sessions.length, count)
  assert.deepEqual(sessions.at(-1).proxies, [{ name: 'h--dsh', subdomain: 'h--dsh' }])
  t.configure({ ...desired, serverAddr: 'frps2.example' }, [])
  await until(() => sessions.length === count + 1 && t.status().state === 'online')
  assert.equal(sessions.at(-1).opts.metas.device_credential, 'dvc')
  sessions.at(-1).emit('proxy', 'h--dsh', { state: 'running' })
  assert.deepEqual(t.status().proxies, { 'h--dsh': { state: 'running' } })
  t.stop()
  assert.deepEqual(t.status().proxies, {}, 'stale proxy state cleared on stop')
})

// --- 编排 ---

class FakeAPI {
  constructor() {
    this.calls = []
    this.pollQueue = []
    this.config = baseConfig()
    this.registered = false
    this.publicConfigsResult = {
      'agent_address.connector_download_urls': {
        macos: 'https://oss.example/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg',
        macos_intel: 'http://oss.example/not-https.dmg',
        windows: '',
      },
      'agent_tunnel.latest_connector_version': 'v1.0.34',
    }
  }
  async createPairRequest(body) {
    this.calls.push(['C01', body])
    return { device_code: `dc_${this.calls.length}`, user_code: 'UC', confirm_code: 'AB12', verification_url: 'https://uumit.com/address/connect?code=UC', expires_in: 600, interval: 0 }
  }
  async pollPairRequest(code) {
    this.calls.push(['C02', code])
    const next = this.pollQueue.shift() || { status: 'pending', retry_after_seconds: 0 }
    if (next instanceof Error) throw next
    return next
  }
  async pairWithCode(body) {
    this.calls.push(['C03', body])
    return pairingResult()
  }
  async getConfig() {
    this.calls.push(['C04'])
    if (this.configError) throw this.configError
    return this.config
  }
  async reportStatus(body) {
    this.calls.push(['C05', body])
    return { config_version: this.ackVersion || this.config.config_version, ...(this.ackUpdate ? { dsh_plugin_update: this.ackUpdate } : {}) }
  }
  async registerService(handle, body) {
    this.calls.push(['REG', handle, body])
    this.config = { ...this.config, services: [{ name: 'dsh', kind: 'http', tier: 'private', host_alias_enabled: true, subdomain: 'my-mac--dsh', frp_type: 'http', status: 'active' }] }
  }
  async unpair() {
    this.calls.push(['C16'])
  }
  async publicConfigs() {
    this.calls.push(['PUB'])
    if (this.publicConfigsError) throw this.publicConfigsError
    return this.publicConfigsResult
  }
  async reportEvents(events) {
    this.calls.push(['EVENTS', events])
    return { accepted: events.length, rejected: [] }
  }
  async reportPluginEvents(events) {
    this.calls.push(['PLUGIN_EVENTS', events])
    return { accepted: events.length, rejected: [] }
  }
  close() {}
}

function baseConfig() {
  return {
    device_id: '0b7f1c9e-0000-4000-8000-000000000001',
    handle: 'my-mac',
    address: 'https://my-mac.uumit.cn',
    config_version: 'v1',
    edition: 'cn',
    node: { node_id: 'cn-east-1', server_addr: 't1.uumit.cn', server_port: 7443, tls: true, fallback: { protocol: 'wss', server_port: 443 } },
    node_candidates: [],
    tunnel_token: 'tunnel-secret',
    frp_user: '0b7f1c9e-0000-4000-8000-000000000001',
    heartbeat_interval_sec: 10,
    heartbeat_timeout_sec: 30,
    serving_report_interval_sec: 60,
    services: [],
    paused: false,
  }
}

function pairingResult() {
  return { device_id: '0b7f1c9e-0000-4000-8000-000000000001', device_credential: 'dvc_secret', handle: 'my-mac', config: baseConfig() }
}

class FakeTunnel extends EventEmitter {
  constructor() {
    super()
    this.configured = []
    this.stopped = 0
  }
  configure(d, p) {
    this.configured.push({ d, p })
  }
  stop() {
    this.stopped++
  }
  status() {
    return { state: 'online', transport: 'tls', proxies: {} }
  }
}

function makeAgent(api = new FakeAPI(), extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-agent-'))
  const store = new Store(join(dir, 'uumit-remote'))
  const tunnel = new FakeTunnel()
  const agent = new RemoteAgent({
    store,
    dshOrigin: () => 'http://127.0.0.1:1',
    version: '0.1.0',
    env: {},
    clientFactory: () => api,
    tunnelFactory: () => tunnel,
    pollMinMs: 1,
    ...extra,
  })
  return { agent, api, tunnel, store, cleanup: () => rmSync(dir, { recursive: true, force: true }) }
}

test('编排：浏览器确认 → 批准后保存凭证、登记应用、按档位建代理', async () => {
  const { agent, api, tunnel, store, cleanup } = makeAgent()
  try {
    api.pollQueue.push({ status: 'pending', retry_after_seconds: 0 }, { status: 'approved', retry_after_seconds: 0, pairing: pairingResult() })
    const p = await agent.startPairing()
    assert.equal(p.confirm_code, 'AB12')
    // 后端下发的确认页在官网域名上时，同样归一为网页应用域名
    assert.equal(p.verification_url, 'https://m.uumit.com/address/connect?code=UC')
    assert.ok(!('device_code' in p), 'device_code never exposed')
    const c01 = api.calls[0][1]
    assert.equal(c01.runtime, 'dsh-plugin')
    assert.deepEqual(c01.detected_apps, ['dsh'])
    assert.match(c01.device_fingerprint, /^sha256:/)
    await until(() => agent.status().state === 'paired' && tunnel.configured.length > 0)
    assert.equal(store.loadCredentials().deviceCredential, 'dvc_secret')
    assert.ok(api.calls.some((c) => c[0] === 'REG' && c[2].name === 'dsh' && c[2].kind === 'http'))
    const last = tunnel.configured.at(-1)
    assert.deepEqual(last.p, [{ name: 'my-mac--dsh', subdomain: 'my-mac--dsh' }])
    assert.equal(last.d.token, 'tunnel-secret')
    assert.equal(last.d.deviceCredential, 'dvc_secret')
    assert.equal(last.d.fallbackPort, 443)
    const st = agent.status()
    assert.equal(st.service.entry_url, 'https://dsh--my-mac.uumit.cn/')
    assert.match(st.service.entry_qr_data_url, /^data:image\/svg\+xml;charset=utf-8,/)
    assert.match(decodeURIComponent(st.service.entry_qr_data_url.split(',')[1]), /<svg[^>]+shape-rendering="crispEdges"/)
    // 确认页在官网域名上时，网页入口按正式网页 m.uumit.com 保存
    assert.equal(st.web_base, 'https://m.uumit.com')
    assert.ok(!JSON.stringify(st).includes('dvc_secret') && !JSON.stringify(st).includes('tunnel-secret'))
    agent.stop()
  } finally {
    cleanup()
  }
})

test('编排：关闭档或暂停时不建代理', async () => {
  const api = new FakeAPI()
  api.config = { ...baseConfig(), services: [{ name: 'dsh', kind: 'http', tier: 'disabled', host_alias_enabled: true, subdomain: 'my-mac--dsh', frp_type: 'http', status: 'disabled' }] }
  const { agent, tunnel, cleanup } = makeAgent(api)
  try {
    await agent.pairWithCode('k7qx-m2pa')
    assert.deepEqual(tunnel.configured.at(-1).p, [])
    assert.ok(!api.calls.some((c) => c[0] === 'REG'))
    assert.equal(api.calls.find((c) => c[0] === 'C03')[1].pair_code, 'K7QX-M2PA')
    api.config = { ...api.config, paused: true, services: [{ ...api.config.services[0], tier: 'private', status: 'active' }] }
    await agent.refreshConfig()
    assert.deepEqual(tunnel.configured.at(-1).p, [])
    agent.stop()
  } finally {
    cleanup()
  }
})

test('编排：拒绝、过期自动重发一次', async () => {
  const { agent, api, cleanup } = makeAgent()
  try {
    api.pollQueue.push({ status: 'denied', retry_after_seconds: 0 })
    await agent.startPairing()
    await until(() => agent.status().state === 'unpaired')
    assert.equal(agent.status().last_error.error_code, 'PAIRING_DENIED')
    api.pollQueue.push({ status: 'expired', retry_after_seconds: 0 }, { status: 'expired', retry_after_seconds: 0 })
    await agent.startPairing()
    await until(() => agent.status().state === 'unpaired')
    assert.equal(api.calls.filter((c) => c[0] === 'C01').length, 3)
    assert.equal(agent.status().last_error.error_code, 'PAIRING_EXPIRED')
  } finally {
    agent.stop()
    cleanup()
  }
})

test('编排：配置接口返回 DEVICE_REVOKED 时停止通道、删除凭证并提示重新连接', async () => {
  const { agent, api, tunnel, store, cleanup } = makeAgent()
  try {
    await agent.pairWithCode('K7QXM2PA')
    api.configError = new APIError({ httpStatus: 401, errorCode: 'DEVICE_REVOKED', message: 'revoked' })
    await agent.refreshConfig()
    assert.equal(store.loadCredentials(), null)
    assert.ok(tunnel.stopped > 0)
    const st = agent.status()
    assert.equal(st.state, 'unpaired')
    assert.equal(st.revoked, true)
    assert.equal(st.last_error.error_code, 'DEVICE_REVOKED')
  } finally {
    agent.stop()
    cleanup()
  }
})

test('编排：状态回执版本变化时立即重拉配置；断开调用 C16 并清理', async () => {
  const { agent, api, store, cleanup } = makeAgent()
  try {
    await agent.pairWithCode('K7QXM2PA')
    const before = api.calls.filter((c) => c[0] === 'C04').length
    api.ackVersion = 'v2'
    await agent.reportStatus()
    const c05 = api.calls.find((c) => c[0] === 'C05')[1]
    assert.equal(c05.services[0].name, 'dsh')
    assert.equal(c05.services[0].local_reachable, false)
    assert.equal(c05.connector_version, '0.1.0')
    assert.ok(api.calls.filter((c) => c[0] === 'C04').length > before)
    await agent.unpair()
    assert.ok(api.calls.some((c) => c[0] === 'C16'))
    assert.equal(store.loadCredentials(), null)
    assert.equal(agent.status().state, 'unpaired')
  } finally {
    agent.stop()
    cleanup()
  }
})

test('编排：重启后续上未过期的确认请求', async () => {
  const api = new FakeAPI()
  const first = makeAgent(api)
  await first.agent.startPairing()
  first.agent.stop()
  const second = new RemoteAgent({ store: first.store, dshOrigin: () => 'http://127.0.0.1:1', version: '0.1.0', env: {}, clientFactory: () => api, tunnelFactory: () => new FakeTunnel(), pollMinMs: 1 })
  try {
    api.pollQueue.push({ status: 'approved', retry_after_seconds: 0, pairing: pairingResult() })
    await second.init()
    assert.equal(second.status().state, 'pairing')
    await until(() => second.status().state === 'paired')
  } finally {
    second.stop()
    first.cleanup()
  }
})

test('网页入口：正式环境内地版是 m.uumit.com（不是官网 uumit.com），旧值会被映射', () => {
  assert.equal(productionWebBase('cn'), 'https://m.uumit.com')
  assert.equal(productionWebBase(undefined), 'https://m.uumit.com')
  assert.equal(productionWebBase('global'), 'https://m.uumit.ai')
  assert.equal(normalizeWebBase('https://uumit.com'), 'https://m.uumit.com')
  assert.equal(normalizeWebBase('https://www.uumit.com/'), 'https://m.uumit.com')
  assert.equal(normalizeWebBase('https://uumit.com/address/devices'), 'https://m.uumit.com/address/devices')
  assert.equal(normalizeWebBase('https://pre.uumit.com/'), 'https://pre.uumit.com')
  assert.equal(normalizeWebBase('https://m.uumit.com'), 'https://m.uumit.com')
  assert.equal(normalizeWebBase('https://uumit.io'), 'https://m.uumit.ai')
  assert.equal(normalizeWebBase('https://uumit.com/address/connect?code=ABCD'), 'https://m.uumit.com/address/connect?code=ABCD')
  assert.equal(normalizeWebBase(''), '')
})

test('客户端下载：按本机系统推荐、过滤非法地址并短时缓存', async () => {
  const { agent, api, cleanup } = makeAgent()
  try {
    const info = await agent.clientDownload()
    assert.equal(info.version, '1.0.34')
    assert.equal(info.urls.macos, 'https://oss.example/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg')
    assert.ok(!('macos_intel' in info.urls), '非 https 地址被过滤')
    assert.ok(!('windows' in info.urls), '空地址被过滤')
    assert.equal(info.fallback_url, 'https://uumit.com/download/')
    assert.ok(['macos', 'macos_intel', 'windows', 'linux', 'linux_arm64', null].includes(info.recommended))
    const calls = api.calls.filter((c) => c[0] === 'PUB').length
    assert.equal(calls, 1)
    await agent.clientDownload()
    assert.equal(api.calls.filter((c) => c[0] === 'PUB').length, calls, '缓存命中不重复请求')
    await agent.clientDownload({ force: true })
    assert.equal(api.calls.filter((c) => c[0] === 'PUB').length, calls + 1)
  } finally {
    cleanup()
  }
})

test('统计固定开启，无需授权开关', async () => {
  const { agent, api, cleanup } = makeAgent()
  try {
    await agent.init()
    assert.ok(agent.events)
    assert.equal(agent.status().usage.enabled, true)
    assert.ok(agent.status().usage.session_id)
    assert.equal(typeof agent.setUsage, 'undefined')
    assert.equal(agent.recordClientEvent({ event: 'plugin.started' }), true)
  } finally {
    agent.stop()
    cleanup()
  }
})

test('客户端事件：界面事件进入本地队列并批量上报到连接器事件接口', async () => {
  const { agent, api, cleanup } = makeAgent()
  try {
    await agent.pairWithCode('K7QXM2PA')
    agent.recordClientEvent({
      event: 'agent_address.download_clicked',
      page: 'dsh_panel',
      session_id: 'session-1',
      properties: { platform: 'macos', version: '1.0.34', recommended: true, ch: 'dsh_plugin', token: 'secret' },
    })
    assert.equal(agent.recordClientEvent({ event: 'bad.event', properties: {} }), false)
    await agent.events.flush()
    const sent = api.calls.find((c) => c[0] === 'EVENTS')[1]
    const download = sent.find((ev) => ev.event === 'agent_address.download_clicked')
    assert.ok(download)
    assert.equal(download.session_id, 'session-1')
    assert.equal(download.app_version, '0.1.0')
    assert.deepEqual(download.properties, { platform: 'macos', version: '1.0.34', recommended: true, ch: 'dsh_plugin', consent: true })
    assert.ok(sent.every((ev) => typeof ev.anonymous_id === 'string' && ev.anonymous_id.length > 0))
  } finally {
    agent.stop()
    cleanup()
  }
})

test('客户端事件：配对前匿名上报安装/配对事件，配对后切回设备鉴权并带匿名标识', async () => {
  const { agent, api, cleanup } = makeAgent()
  try {
    await agent.init()
    await agent.events.flush()
    const publicBatch = api.calls.find((c) => c[0] === 'PLUGIN_EVENTS')[1]
    const started = publicBatch.find((ev) => ev.event === 'plugin.started')
    assert.ok(started)
    assert.equal(started.properties.plugin_version, '0.1.0')
    assert.equal(started.properties.host_kind, 'web')
    assert.equal(started.properties.first_run, true)
    assert.equal(typeof started.anonymous_id, 'string')
    assert.ok(started.anonymous_id.length > 0)

    await agent.pairWithCode('K7QXM2PA')
    await agent.events.flush()
    const deviceBatch = api.calls.filter((c) => c[0] === 'EVENTS').at(-1)[1]
    assert.ok(deviceBatch.some((ev) => ev.event === 'pairing.started' && ev.properties.pairing_kind === 'pair_code'))
    assert.ok(deviceBatch.some((ev) => ev.event === 'pairing.approved' && typeof ev.properties.duration_ms === 'number'))
    assert.ok(deviceBatch.some((ev) => ev.event === 'service.registered' && ev.properties.ok === true))
    assert.ok(deviceBatch.every((ev) => ev.anonymous_id === started.anonymous_id))
  } finally {
    agent.stop()
    cleanup()
  }
})

test('匿名投递丢失回执后发生配对，原事件重发仍匿名，新增设备事件单独发送', async () => {
  const { agent, api, cleanup } = makeAgent()
  try {
    await agent.init()
    const original = api.reportPluginEvents.bind(api)
    let lost = true
    api.reportPluginEvents = async (events) => {
      const result = await original(events)
      if (lost) {
        lost = false
        throw new Error('模拟回执丢失')
      }
      return result
    }
    await agent.events.flush()
    const first = api.calls.find(([kind]) => kind === 'PLUGIN_EVENTS')[1][0]
    await agent.pairWithCode('K7QXM2PA')
    await agent.events.flush()
    const batches = api.calls.filter(([kind]) => kind === 'PLUGIN_EVENTS')
    assert.equal(batches.length, 2)
    assert.equal(batches[1][1][0].event_id, first.event_id)
    const paired = api.calls.filter(([kind]) => kind === 'EVENTS').flatMap(([, items]) => items)
    assert.ok(!paired.some((item) => item.event_id === first.event_id))
    assert.ok(paired.some((item) => item.event === 'service.registered'))
  } finally {
    agent.stop()
    cleanup()
  }
})

test('服务登记失败会暴露 issue 并支持手动重试', async () => {
  const api = new FakeAPI()
  const original = api.registerService.bind(api)
  let fail = true
  api.registerService = async (handle, body) => {
    if (fail) throw new APIError({ httpStatus: 503, errorCode: 'TUNNEL_UNAVAILABLE', message: 'unavailable' })
    return original(handle, body)
  }
  const { agent, cleanup } = makeAgent(api)
  try {
    await agent.pairWithCode('K7QXM2PA')
    assert.equal(agent.status().issue, 'register_failed')
    fail = false
    await agent.retryRegisterService()
    assert.ok(agent.status().service)
    assert.equal(agent.status().issue, null)
    await agent.events.flush()
    const sent = api.calls.filter((c) => c[0] === 'EVENTS').flatMap((c) => c[1])
    const registers = sent.filter((ev) => ev.event === 'service.registered')
    assert.ok(registers.some((ev) => ev.properties.ok === false && ev.properties.error_code === 'TUNNEL_UNAVAILABLE'))
    assert.ok(registers.some((ev) => ev.properties.ok === true))
  } finally {
    agent.stop()
    cleanup()
  }
})

test('生命周期事件：隧道上线记录 plugin.tunnel_connected 与连接耗时', async () => {
  const { agent, api, tunnel, cleanup } = makeAgent()
  try {
    await agent.pairWithCode('K7QXM2PA')
    tunnel.status = () => ({ state: 'connecting', transport: 'tls', proxies: {} })
    tunnel.emit('status')
    tunnel.status = () => ({ state: 'online', transport: 'tls', proxies: {} })
    tunnel.emit('online', { transport: 'tls' })
    await agent.events.flush()
    const sent = api.calls.filter((c) => c[0] === 'EVENTS').flatMap((c) => c[1])
    const connected = sent.find((ev) => ev.event === 'plugin.tunnel_connected')
    assert.ok(connected)
    assert.equal(connected.properties.transport, 'tls')
    assert.equal(connected.properties.entry, 'paired')
    assert.ok(connected.properties.connect_ms >= 0)
    tunnel.emit('online', { transport: 'wss' })
    await agent.events.flush()
    const reconnected = api.calls.filter((c) => c[0] === 'EVENTS').flatMap((c) => c[1]).filter((ev) => ev.event === 'plugin.tunnel_connected').at(-1)
    assert.equal(reconnected.properties.entry, 'reconnect')
    assert.equal(reconnected.properties.transport, 'wss')
  } finally {
    agent.stop()
    cleanup()
  }
})


test('上报与状态：携带插件版本、DSH 版本、宿主类型与兼容信息', async () => {
  const compat = { level: 'ok', host_kind: 'desktop', dsh_version: '0.3.0-rc.2', missing: [] }
  const { agent, api, cleanup } = makeAgent(new FakeAPI(), { hostKind: 'desktop', dshVersion: '0.3.0-rc.2', compat })
  try {
    await agent.pairWithCode('K7QXM2PA')
    await agent.reportStatus()
    const body = api.calls.find((c) => c[0] === 'C05')[1]
    assert.equal(body.connector_version, '0.1.0')
    assert.equal(body.plugin_version, '0.1.0')
    assert.equal(body.dsh_version, '0.3.0-rc.2')
    assert.equal(body.host_kind, 'desktop')
    assert.equal(typeof body.node_version, 'string')
    const st = agent.status()
    assert.equal(st.host_kind, 'desktop')
    assert.equal(st.dsh_version, '0.3.0-rc.2')
    assert.deepEqual(st.compat, compat)
    api.config.client_features = { dsh_model_market: true }
    api.config.dsh_valid_until = new Date(agent.now() + 3600000).toISOString()
    await agent.refreshConfig()
    assert.deepEqual(agent.status().client_features, { dsh_model_market: true })
    agent.benefitVerifiedAt -= 91000
    assert.equal(agent.status().client_features.dsh_model_market, false)
    api.config.dsh_valid_until = new Date(agent.now() - 100).toISOString()
    await agent.refreshConfig()
    assert.equal(agent.status().client_features.dsh_model_market, false)
  } finally {
    cleanup()
  }
})

test('平台更新提示：配置下发可见，状态回执要求更新时停止隧道', async () => {
  const api = new FakeAPI()
  api.config = {
    ...baseConfig(),
    dsh_plugin_update: { state: 'update_available', latest: '0.1.0-beta.8', message: '有新版本' },
  }
  const { agent, tunnel, cleanup } = makeAgent(api)
  try {
    await agent.pairWithCode('K7QXM2PA')
    assert.equal(agent.status().update.state, 'update_available')
    assert.equal(agent.status().update.target_version, '0.1.0-beta.8')
    const stoppedBefore = tunnel.stopped
    api.ackUpdate = { state: 'update_required', min_supported: '0.1.0-beta.8' }
    await agent.reportStatus()
    assert.equal(agent.status().update.state, 'update_required')
    assert.equal(agent.status().issue, 'plugin_update_required')
    assert.ok(tunnel.stopped > stoppedBefore)
  } finally {
    agent.stop()
    cleanup()
  }
})

test('共享状态单活跃隧道：自动连接不抢占，手动可接管，丢失后原实例停止隧道', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-active-'))
  const store = new Store(join(dir, 'uumit-remote'))
  const api = new FakeAPI()
  const tunnelA = new FakeTunnel()
  const tunnelB = new FakeTunnel()
  const base = {
    store,
    dshOrigin: () => 'http://127.0.0.1:1',
    version: '0.1.0',
    env: {},
    clientFactory: () => api,
    pollMinMs: 1,
    activeCheckMs: 50,
  }
  const a = new RemoteAgent({ ...base, tunnelFactory: () => tunnelA, instanceId: 'inst-a', hostKind: 'web' })
  let b = null
  try {
    await a.pairWithCode('K7QXM2PA')
    assert.equal(a.status().active_here, true)
    assert.ok(tunnelA.configured.length > 0)
    // 另一个 DSH 进程在共享目录已有凭证后启动
    b = new RemoteAgent({ ...base, tunnelFactory: () => tunnelB, instanceId: 'inst-b', hostKind: 'desktop', dshVersion: '0.3.0-rc.2' })
    await b.init()
    assert.equal(b.status().active_here, false)
    assert.equal(b.status().active_elsewhere.host_kind, 'web')
    assert.equal(tunnelB.configured.length, 0)
    await b.goOnline({ takeOver: true })
    assert.equal(b.status().active_here, true)
    assert.equal(b.status().active_elsewhere, null)
    await a.reportStatus()
    assert.equal(a.status().active_here, false)
    assert.equal(a.status().active_elsewhere.host_kind, 'desktop')
    assert.ok(tunnelA.stopped > 0)
    b.stop()
    assert.equal(store.readJSON('activeHost'), null)
  } finally {
    a.stop()
    b?.stop()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('共享状态活跃锁：过期记录可回收，不同 PID 死进程不阻塞', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-active-stale-'))
  const store = new Store(join(dir, 'uumit-remote'))
  const api = new FakeAPI()
  const { agent, cleanup } = makeAgent(api)
  try {
    store.writeJSON('activeHost', {
      instance_id: 'old',
      host_kind: 'web',
      pid: 999999,
      origin: 'http://127.0.0.1:1',
      started_at: new Date(Date.now() - 600000).toISOString(),
      updated_at: new Date(Date.now() - 600000).toISOString(),
    })
    await agent.pairWithCode('K7QXM2PA')
    assert.equal(agent.status().active_here, true)
  } finally {
    agent.stop()
    cleanup()
    rmSync(dir, { recursive: true, force: true })
  }
})
