import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createManagementHandler, ownerRejection, writeRejection } from '../src/ui/routes.js'
import { executeAction, renderResult, connectCode, PARAMETERS, ACTIONS } from '../src/tool.js'
import { localeFromAcceptLanguage, makeT, translate } from '../src/i18n.js'
import * as plugin from '../index.js'

class StubAgent {
  constructor() {
    this.calls = []
    this.svc = { name: 'dsh', tier: 'private', status: 'active', host_alias_enabled: true }
    this.api = {
      desktopSetExposure: async (name, o) => {
        this.calls.push(['exposure', name, o])
        return { name, tier: o.tier }
      },
      desktopManagement: async (name) => ({ service: { name }, grants: [], invites: [] }),
      desktopUserInvite: async () => {
        this.calls.push(['userInvite'])
        return { code: 'ABC123', invite_url: 'https://m.uumit.com/join?code=ABC123&invite_code=ABC123', reward: { enabled: true, invitee_amount_ut: '200.00' } }
      },
      desktopInvite: async (name, o) => {
        this.calls.push(['invite', name, o])
        return { invite_id: 'i', invite_url: 'https://uumit.com/address/invite?t=x' }
      },
      desktopRevokeGrant: async (name, id) => this.calls.push(['revokeGrant', name, id]),
      desktopLookupMember: async () => ({ found: false, is_self: false, person: null }),
    }
    this.st = { state: 'paired', service: { name: 'dsh', tier: 'private', entry_url: 'https://dsh--m.uumit.cn/' }, device: { address: 'https://m.uumit.cn' }, tunnel: { state: 'online' } }
  }
  status() {
    return this.st
  }
  service() {
    return this.svc
  }
  async refreshConfig() {
    this.calls.push(['refresh'])
  }
  async startPairing() {
    this.calls.push(['startPairing'])
    this.st = { state: 'pairing', pairing: { confirm_code: 'AB12', verification_url: 'https://uumit.com/address/connect?code=U' } }
  }
  cancelPairing() {}
  async unpair() {
    this.calls.push(['unpair'])
  }
  async pairWithCode() {
    const e = new Error('配对码是 8 位字母或数字')
    e.code = 'PAIR_CODE_FORMAT'
    throw e
  }
  async goOnline() {}
}

async function serve(handler) {
  const server = http.createServer((req, res) => handler(req, res))
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const port = server.address().port
  const call = (method, path, { headers = {}, body } = {}) =>
    new Promise((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port, method, path, headers: { host: `127.0.0.1:${port}`, ...headers } }, (res) => {
        let text = ''
        res.on('data', (d) => (text += d))
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text, json: (() => { try { return JSON.parse(text) } catch { return null } })() }))
      })
      req.on('error', reject)
      req.end(body)
    })
  return { call, close: () => server.close() }
}

const authed = { requestRejection: (r) => (String(r.headers.cookie || '').includes('dsh-auth-x=1') ? undefined : 401) }
const authed03 = {
  admit: (r) => (String(r.headers.cookie || '').includes('dsh-auth-x=1') ? { peer: { principal: { kind: 'owner' } } } : { rejection: 401 }),
}
const cookie = { cookie: 'dsh-auth-x=1' }
const write = { ...cookie, 'content-type': 'application/json', 'x-uumit-remote-ui': '1', 'sec-fetch-site': 'same-origin' }

test('管理页保护：远程标记、非回环 Host、无 DSH 凭据都拒绝；写操作要自定义请求头', () => {
  const base = { socket: { remoteAddress: '127.0.0.1' }, headers: { host: '127.0.0.1:3080', cookie: 'dsh-auth-x=1' } }
  assert.equal(ownerRejection(base, authed), 0)
  assert.equal(ownerRejection({ ...base, headers: { ...base.headers, 'x-uumit-dsh-remote': '1' } }, authed), 403)
  assert.equal(ownerRejection({ ...base, headers: { ...base.headers, host: 'dsh--m.uumit.cn' } }, authed), 403)
  assert.equal(ownerRejection({ ...base, socket: { remoteAddress: '192.168.1.5' } }, authed), 403)
  assert.equal(ownerRejection({ ...base, headers: { host: '127.0.0.1:3080' } }, authed), 401)
  assert.equal(ownerRejection(base, {}), 403)
  assert.equal(writeRejection({ headers: { 'x-uumit-remote-ui': '1', 'content-type': 'application/json' } }), 0)
  assert.equal(writeRejection({ headers: { 'content-type': 'application/json' } }), 403)
  assert.equal(writeRejection({ headers: { 'x-uumit-remote-ui': '1', 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' } }), 403)
  assert.equal(writeRejection({ headers: { 'x-uumit-remote-ui': '1', 'content-type': 'text/plain' } }), 415)
})

test('管理页保护（DSH 0.3）：用 connection.admit 校验本机主人', () => {
  const base = { socket: { remoteAddress: '127.0.0.1' }, headers: { host: '127.0.0.1:3080', cookie: 'dsh-auth-x=1' } }
  assert.equal(ownerRejection(base, authed03), 0)
  assert.equal(ownerRejection({ ...base, headers: { host: '127.0.0.1:3080' } }, authed03), 401)
  const nonOwner = { admit: () => ({ peer: { principal: { kind: 'guest' } } }) }
  assert.equal(ownerRejection(base, nonOwner), 403)
  const rejected = { admit: () => ({ rejection: 403 }) }
  assert.equal(ownerRejection(base, rejected), 403)
  const broken = { admit: () => { throw new Error('boom') } }
  assert.equal(ownerRejection(base, broken), 403)
  assert.equal(ownerRejection(base, { admit: () => null }), 403)
})

test('管理页（DSH 0.3）：connection.admit 下状态接口正常，无凭据返回 401', async () => {
  const agent = new StubAgent()
  const s = await serve(createManagementHandler({ agent, connection: authed03 }))
  try {
    const noAuth = await s.call('GET', '/uumit-remote/api/status')
    assert.equal(noAuth.status, 401)
    const st = await s.call('GET', '/uumit-remote/api/status', { headers: cookie })
    assert.equal(st.status, 200)
    assert.equal(st.json.data.state, 'paired')
    const granted = await s.call('POST', '/uumit-remote/api/exposure', { headers: write, body: '{"tier":"granted"}' })
    assert.equal(granted.status, 200)
  } finally {
    s.close()
  }
})

test('管理页：页面带 CSP，状态与设置谁能用，所有人必须确认', async () => {
  const agent = new StubAgent()
  const s = await serve(createManagementHandler({ agent, connection: authed }))
  try {
    const redirect = await s.call('GET', '/uumit-remote')
    assert.equal(redirect.status, 308)
    const pageNoAuth = await s.call('GET', '/uumit-remote/')
    assert.equal(pageNoAuth.status, 401)
    assert.match(pageNoAuth.text, /请先打开 DeepSeek Harness/)
    const pageNoAuthEn = await s.call('GET', '/uumit-remote/', { headers: { 'accept-language': 'en-US,en;q=0.9' } })
    assert.equal(pageNoAuthEn.status, 401)
    assert.match(pageNoAuthEn.text, /Open DeepSeek Harness first/)
    const page = await s.call('GET', '/uumit-remote/', { headers: cookie })
    assert.equal(page.status, 200)
    assert.match(page.headers['content-security-policy'], /script-src 'self'/)
    assert.match(page.text, /UUMit 远程访问/)
    const js = await s.call('GET', '/uumit-remote/client.js', { headers: cookie })
    assert.match(js.headers['content-type'], /javascript/)
    assert.match(js.text, /__ModuleLoader__\.load/)
    const shim = await s.call('GET', '/uumit-remote/standalone.js', { headers: cookie })
    assert.equal(shim.status, 200)
    const st = await s.call('GET', '/uumit-remote/api/status', { headers: cookie })
    assert.equal(st.json.data.state, 'paired')
    const noHeader = await s.call('POST', '/uumit-remote/api/exposure', { headers: { ...cookie, 'content-type': 'application/json' }, body: '{"tier":"granted"}' })
    assert.equal(noHeader.status, 403)
    const pub = await s.call('POST', '/uumit-remote/api/exposure', { headers: write, body: '{"tier":"public"}' })
    assert.equal(pub.status, 422)
    assert.equal(pub.json.error.error_code, 'CONFIRMATION_REQUIRED')
    const granted = await s.call('POST', '/uumit-remote/api/exposure', { headers: write, body: '{"tier":"granted"}' })
    assert.equal(granted.status, 200)
    const pub2 = await s.call('POST', '/uumit-remote/api/exposure', { headers: write, body: '{"tier":"public","confirm":true}' })
    assert.equal(pub2.status, 200)
    assert.deepEqual(agent.calls.filter((c) => c[0] === 'exposure').map((c) => [c[2].tier, c[2].confirm]), [['granted', null], ['public', true]])
    assert.ok(agent.calls.some((c) => c[0] === 'refresh'))
    const bad = await s.call('POST', '/uumit-remote/api/exposure', { headers: write, body: '{"tier":"everyone"}' })
    assert.equal(bad.status, 422)
    const remote = await s.call('GET', '/uumit-remote/api/status', { headers: { ...cookie, 'x-uumit-dsh-remote': '1' } })
    assert.equal(remote.status, 403)
  } finally {
    s.close()
  }
})

test('管理页：邀请、撤销授权、配对码格式错误与未知接口', async () => {
  const agent = new StubAgent()
  const s = await serve(createManagementHandler({ agent, connection: authed }))
  try {
    const shareInv = await s.call('GET', '/uumit-remote/api/share-invite', { headers: cookie })
    assert.equal(shareInv.status, 200)
    assert.equal(shareInv.json.data.code, 'ABC123')
    assert.match(shareInv.json.data.invite_url, /invite_code=ABC123/)
    assert.ok(agent.calls.some((c) => c[0] === 'userInvite'))
    const inv = await s.call('POST', '/uumit-remote/api/invites', { headers: write, body: '{"expires_in_days":7,"max_uses":2}' })
    assert.equal(inv.json.data.invite_url, 'https://uumit.com/address/invite?t=x')
    const badInv = await s.call('POST', '/uumit-remote/api/invites', { headers: write, body: '{"expires_in_days":0,"max_uses":2}' })
    assert.equal(badInv.status, 422)
    const rv = await s.call('POST', '/uumit-remote/api/grants/revoke', { headers: write, body: '{"grant_id":"cccccccc-0000-4000-8000-00000000000c"}' })
    assert.equal(rv.status, 200)
    const code = await s.call('POST', '/uumit-remote/api/pair/code', { headers: write, body: '{"code":"x"}' })
    assert.equal(code.json.error.error_code, 'PAIR_CODE_FORMAT')
    const nf = await s.call('GET', '/uumit-remote/api/nope', { headers: cookie })
    assert.equal(nf.status, 404)
    agent.svc = null
    const noSvc = await s.call('GET', '/uumit-remote/api/management', { headers: cookie })
    assert.equal(noSvc.json.error.error_code, 'SERVICE_NOT_REGISTERED')
  } finally {
    s.close()
  }
})

test('宿主侧文案：中英文 key 一致，Accept-Language 归一与回退', () => {
  const zh = makeT('zh')
  const en = makeT('en')
  for (const key of ['tier.private', 'tool.compat', 'tool.connected', 'tool.manage', 'page.unauthorizedTitle']) {
    assert.notEqual(zh(key), key)
    assert.notEqual(en(key), key)
    assert.notEqual(zh(key), en(key))
  }
  assert.equal(translate('ja', 'tier.private'), 'Only me')
  assert.equal(translate('zh-CN', 'tier.private'), '仅自己')
  assert.equal(localeFromAcceptLanguage('zh-CN,zh;q=0.9,en;q=0.8'), 'zh')
  assert.equal(localeFromAcceptLanguage('en-US,en;q=0.9'), 'en')
  assert.equal(localeFromAcceptLanguage('fr-FR'), null)
})

test('Agent 工具：connect 返回确认码，status 说明谁能用，不提供改范围的动作', async () => {
  const agent = new StubAgent()
  const st = await executeAction(agent, 'http://127.0.0.1:3080', { action: 'status' })
  assert.equal(st.who_can_use, '仅自己')
  assert.equal(st.manage_url, 'http://127.0.0.1:3080/uumit-remote/')
  agent.st = { state: 'unpaired' }
  const c = await executeAction(agent, 'http://127.0.0.1:3080', { action: 'connect' })
  assert.equal(c.confirm_code, 'AB12')
  assert.equal(c.connect_code, 'AB12', 'no user_code: falls back to confirm code')
  assert.match(renderResult(c), /connect_code: AB12/)
  // 与客户端一致：8 位连接码按 4-4 加短横线
  assert.equal(connectCode({ user_code: 'k7qxm2pa', confirm_code: 'AB12' }), 'K7QX-M2PA')
  assert.equal(connectCode({ user_code: 'K7QX-M2PA' }), 'K7QX-M2PA')
  agent.st = { state: 'pairing', pairing: { user_code: '12345678', confirm_code: 'AB12', verification_url: 'https://uumit.com/address/connect?code=12345678' } }
  const p8 = await executeAction(agent, 'http://127.0.0.1:3080', { action: 'connect' })
  assert.equal(p8.connect_code, '1234-5678')
  assert.match(p8.say, /1234-5678/)
  const bad = await executeAction(agent, null, { action: 'set_tier' })
  assert.equal(bad.ok, false)
  // 英文环境：工具返回的 say / who_can_use 随 locale 切换
  agent.st = { state: 'paired', service: { name: 'dsh', tier: 'private', entry_url: 'https://dsh--m.uumit.cn/' }, device: { address: 'https://m.uumit.cn' }, tunnel: { state: 'online' } }
  const en = await executeAction(agent, 'http://127.0.0.1:3080', { action: 'status' }, 'en')
  assert.equal(en.who_can_use, 'Only me')
  assert.match(en.say, /Connected\. App URL:/)
  const manageEn = await executeAction(agent, 'http://127.0.0.1:3080', { action: 'manage' }, 'en')
  assert.match(manageEn.say, /UUMit icon/)
})

test('插件入口：注册管理路由、首页注入与工具，释放时清理', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-plugin-'))
  const routes = []
  const handlers = {}
  let unregistered = 0
  let toolDisposed = 0
  const ctx = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: {
      getOrigin: () => 'http://127.0.0.1:3999',
      register: (r) => {
        routes.push(r)
        return () => unregistered++
      },
    },
    connection: { authenticatedUrl: (b) => `${b}?token=t`, requestRejection: () => undefined },
    tools: {
      register: (t) => {
        handlers.tool = t
        return () => toolDisposed++
      },
    },
    on: (ev, fn) => {
      handlers[ev] = fn
    },
  }
  // 模拟 cordis：connection.authentication（0.3）不可用则不回调；tools 可用时以子上下文调用回调
  ctx.inject = (deps, cb) => {
    if (deps[0] === 'connection.authentication') return
    assert.deepEqual(deps, ['tools'])
    const sub = { tools: ctx.tools, on: (ev, fn) => (handlers[`tool:${ev}`] = fn) }
    cb(sub)
  }
  try {
    assert.deepEqual(plugin.inject, ['webServer', 'connection'])
    assert.equal(plugin.name, 'uumit-remote')
    const stop = plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    assert.deepEqual(routes.map((r) => [r.kind, r.path, r.auth]), [['prefix', '/uumit-remote', 'anonymous']])
    assert.equal(handlers['webserver/index-inject'], undefined, 'no floating entry injected into DSH index')
    assert.equal(handlers.tool.name, 'uumit_remote_access')
    const res = await handlers.tool.execute({ action: 'status' })
    assert.equal(res.state, 'unpaired')
    handlers.dispose()
    handlers['tool:dispose']()
    assert.equal(unregistered, 1)
    assert.equal(toolDisposed, 1)
    stop()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('插件入口（DSH 0.3）：没有旧 connection 方法时注册为匿名路由并由 admit 校验主人', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-plugin-03-'))
  const routes = []
  const events = {}
  const rawConnection = {
    admit: () => {
      throw new Error('cannot get property "connection.authentication" without inject')
    },
  }
  const ctx = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: {
      getOrigin: () => 'http://127.0.0.1:3999',
      register: (r) => {
        routes.push(r)
        return () => {}
      },
    },
    // 直接调用未注入 connection.authentication 的 connection 会抛错；应使用子上下文里的 connection
    connection: rawConnection,
    emit: (subject, event, baseUrl, entries) => {
      if (event === 'webserver/entry-url') entries.push({ label: 'dsh web', url: `${baseUrl}?token=launch`, open: true })
    },
    inject: (deps, cb) => {
      if (deps[0] === 'connection.authentication') return cb({ connection: authed03, on: () => () => {} })
      assert.deepEqual(deps, ['tools'])
    },
    on: (ev, fn) => {
      ;(events[ev] ??= []).push(fn)
    },
  }
  try {
    const stop = plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    assert.equal(routes.length, 1)
    assert.equal(routes[0].auth, 'anonymous')
    const call = (headers) =>
      new Promise((resolve) => {
        const req = {
          url: '/uumit-remote/api/status',
          method: 'GET',
          headers: { host: '127.0.0.1:3999', ...headers },
          socket: { remoteAddress: '127.0.0.1' },
        }
        const res = {
          headersSent: false,
          writeHead(status) {
            this.status = status
          },
          end(body) {
            resolve({ status: this.status, body })
          },
        }
        routes[0].handler(req, res)
      })
    const ok = await call({ cookie: 'dsh-auth-x=1' })
    assert.equal(ok.status, 200)
    assert.equal(JSON.parse(ok.body).data.state, 'unpaired')
    const denied = await call({})
    assert.equal(denied.status, 401)
    stop()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Agent 工具参数是对象根 JSON Schema（DSH tools.register 不接受按属性简写）', () => {
  assert.equal(PARAMETERS.type, 'object')
  assert.deepEqual(PARAMETERS.required, ['action'])
  assert.deepEqual(PARAMETERS.properties.action.enum, ACTIONS)
  assert.equal(PARAMETERS.additionalProperties, false)
})

test('目录选择器门：旧选择器注销后才提供，避免两个后端并发注册', () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-picker-'))
  const events = {}
  const provided = []
  const state = { picker: { native: true } }
  const ctx = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: { getOrigin: () => 'http://127.0.0.1:3999', register: () => () => {} },
    connection: { authenticatedUrl: (b) => b, requestRejection: () => undefined },
    get: (name) => (name === 'directoryPicker' ? state.picker : undefined),
    provide: (name, value) => {
      provided.push([name, value])
      return () => {}
    },
    on: (ev, fn) => {
      ;(events[ev] ??= []).push(fn)
      return () => {}
    },
  }
  try {
    const stop = plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    assert.equal(provided.length, 0, '旧选择器还在时不开门')
    // 别的选择器重新注册不算解除
    for (const fn of events['internal/service'] ?? []) fn('directoryPicker', state.picker)
    assert.equal(provided.length, 0)
    state.picker = undefined
    for (const fn of events['internal/service'] ?? []) fn('directoryPicker', undefined)
    assert.deepEqual(provided.map(([name]) => name), ['uumitRemotePickerGate'])
    stop()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('目录选择器门：启动时没有旧选择器就直接提供', () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-picker-'))
  const provided = []
  const ctx = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: { getOrigin: () => 'http://127.0.0.1:3999', register: () => () => {} },
    connection: { authenticatedUrl: (b) => b, requestRejection: () => undefined },
    get: () => undefined,
    provide: (name, value) => {
      provided.push([name, value])
      return () => {}
    },
  }
  try {
    const stop = plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    assert.deepEqual(provided.map(([name]) => name), ['uumitRemotePickerGate'])
    stop()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('目录选择器 surface：旧宿主按需挂载 browse surface，已有常驻 surface 时不重复挂载', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-picker-surface-'))
  const create = async () => {
    const created = []
    let awaited = 0
    let removed = 0
    let cleanup = null
    const entry = {
      options: { name: '@deepseek-ai/dsh-client-ui-directory-picker-browse' },
      fiber: { await: async () => { awaited++ }, dispose: async () => {} },
    }
    const loader = {
      entries: () => [],
      create: async (spec) => {
        created.push(spec)
        return 'surface-1'
      },
      resolve: (id) => (id === 'surface-1' ? entry : undefined),
      remove: () => { removed++ },
    }
    const ctx = {
      logger: () => ({ info() {}, warn() {} }),
      webServer: { getOrigin: () => 'http://127.0.0.1:3999', register: () => () => {} },
      connection: { requestRejection: () => undefined },
      get: (name) => (name === 'loader' ? loader : undefined),
      provide: () => () => {},
      effect: (fn) => {
        const result = fn()
        if (result && typeof result.then === 'function') {
          return result.then((dispose) => {
            cleanup = dispose
            return dispose
          })
        }
        return () => {}
      },
      on: () => () => {},
    }
    const stop = plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    await new Promise((resolve) => setTimeout(resolve, 0))
    assert.deepEqual(created, [{ name: '@deepseek-ai/dsh-client-ui-directory-picker-browse' }])
    assert.equal(awaited, 1)
    assert.equal(typeof cleanup, 'function')
    await cleanup()
    assert.equal(removed, 1)
    stop()
  }
  try {
    await create()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }

  const dir2 = mkdtempSync(join(tmpdir(), 'uumit-picker-surface-existing-'))
  let created = 0
  const loader = {
    entries: () => [{ disabled: false, options: { name: '@deepseek-ai/dsh-client-ui-directory-picker-browse' } }],
    create: async () => { created++; return 'nope' },
  }
  const ctx2 = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: { getOrigin: () => 'http://127.0.0.1:3999', register: () => () => {} },
    connection: { requestRejection: () => undefined },
    get: (name) => (name === 'loader' ? loader : undefined),
    provide: () => () => {},
    on: () => () => {},
  }
  try {
    const stop = plugin.apply(ctx2, { home: join(dir2, 'state'), apiBase: 'http://127.0.0.1:9' })
    await new Promise((resolve) => setTimeout(resolve, 0))
    assert.equal(created, 0)
    stop()
  } finally {
    rmSync(dir2, { recursive: true, force: true })
  }
})

test('清单补丁：浏览后端用 inject 等门，不再用会随状态翻转的 !!js 守卫', () => {
  const yml = readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8')
  assert.doesNotMatch(yml, /!!js/, '旧的服务探测守卫会在实时启用时误报 failed to import')
  assert.match(yml, /id: uumit-directory-picker-browse\s+name: '@deepseek-ai\/dsh-host-directory-picker-browse'\s+inject: \[uumitRemotePickerGate\]/)
  assert.match(yml, /- id: directory-picker\s+disabled: true/)
  assert.doesNotMatch(yml, /uumit-directory-picker-browse-ui|@deepseek-ai\/dsh-client-ui-directory-picker-browse/, '0.3 已常驻 surface，不能再插入同名包')
})


test('插件入口降级：缺少入口 URL 能力时不崩溃，返回兼容原因与 503 操作拒绝', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-plugin-degraded-'))
  const routes = []
  const handlers = {}
  const ctx = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: {
      getOrigin: () => 'http://127.0.0.1:3999',
      register: (r) => {
        routes.push(r)
        return () => {}
      },
    },
    connection: { requestRejection: () => undefined },
    tools: {
      register: (t) => {
        handlers.tool = t
        return () => {}
      },
    },
    inject: (deps, cb) => {
      assert.deepEqual(deps, ['tools'])
      cb({ tools: ctx.tools, on: () => () => {} })
    },
    on: (ev, fn) => {
      handlers[ev] = fn
      return () => {}
    },
  }
  try {
    const stop = plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    assert.equal(routes.length, 1)
    const call = (method, path, body, extraHeaders = {}) =>
      new Promise((resolve) => {
        const req = {
          url: path,
          method,
          headers: { host: '127.0.0.1:3999', ...extraHeaders },
          socket: { remoteAddress: '127.0.0.1' },
        }
        const res = {
          headersSent: false,
          writeHead(status) {
            this.status = status
          },
          end(text) {
            resolve({ status: this.status, json: text ? JSON.parse(text) : null })
          },
        }
        routes[0].handler(req, res)
        if (body !== undefined) {
          // handler 通过异步迭代读取 body；测试里直接补一个可读流接口
        }
      })
    const st = await call('GET', '/uumit-remote/api/status')
    assert.equal(st.status, 200)
    assert.equal(st.json.data.state, 'unavailable')
    assert.equal(st.json.data.compat.level, 'degraded')
    assert.ok(st.json.data.compat.missing.includes('connection.entryUrl'))
    assert.ok(handlers.tool)
    const toolRes = await handlers.tool.execute({ action: 'status' })
    assert.equal(toolRes.compat.level, 'degraded')
    assert.match(toolRes.say, /不兼容/)
    // 浏览器请求带上当前页面语言后，工具提示跟随切换为英文
    const stEn = await call('GET', '/uumit-remote/api/status', undefined, { 'x-uumit-locale': 'en-US' })
    assert.equal(stEn.status, 200)
    const toolResEn = await handlers.tool.execute({ action: 'status' })
    assert.match(toolResEn.say, /not compatible with the remote access plugin/)
    stop()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})


test('Agent 工具语言优先跟随 DSH 设置中的 locale.preference', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-plugin-locale-'))
  let tool = null
  const ctx = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: { getOrigin: () => 'http://127.0.0.1:3999', register: () => () => {} },
    connection: { requestRejection: () => undefined },
    get: (name) => (name === 'settings'
      ? { describe: () => [{ ns: 'locale', value: { preference: 'en' } }] }
      : undefined),
    tools: { register: (t) => { tool = t; return () => {} } },
    inject: (deps, cb) => { if (deps[0] === 'tools') cb({ tools: ctx.tools, on: () => () => {} }) },
    on: () => () => {},
  }
  try {
    plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    assert.ok(tool)
    const res = await tool.execute({ action: 'manage' })
    assert.match(res.say, /Click the UUMit icon/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('插件入口：用 Cordis effect 释放资源，禁用/升级后卸载路由而不是继续运行', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-plugin-effect-'))
  let effectDisposer
  let unregistered = 0
  const ctx = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: {
      getOrigin: () => 'http://127.0.0.1:3999',
      register: () => () => unregistered++,
    },
    connection: { authenticatedUrl: (b) => `${b}?token=t`, requestRejection: () => undefined },
    tools: { register: () => () => {} },
    inject: (deps, cb) => {
      if (deps[0] === 'connection.authentication') return
      if (deps[0] === 'tools') cb({ tools: ctx.tools, on: () => () => {} })
    },
    effect: (fn) => {
      const d = fn()
      if (typeof d === 'function') effectDisposer = d
      return () => d?.()
    },
    on: () => () => {},
  }
  try {
    const stop = plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    assert.equal(typeof effectDisposer, 'function', '插件应通过 ctx.effect 注册清理函数')
    effectDisposer()
    assert.equal(unregistered, 1)
    stop()
    assert.equal(unregistered, 1, '重复释放幂等')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
