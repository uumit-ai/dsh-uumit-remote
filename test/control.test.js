import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtempSync, statSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PlatformClient, APIError, normalizeAPIBase, isCredentialRejected } from '../src/control/api.js'
import { Store } from '../src/control/store.js'
import { fingerprint, deviceName, localRenameIdeas, FINGERPRINT_PREFIX } from '../src/control/device.js'
import { serviceEntry, validServiceName } from '../src/control/entry.js'

function fakePlatform(handler) {
  const calls = []
  const server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (d) => (body += d))
    req.on('end', () => {
      const call = { method: req.method, url: req.url, headers: req.headers, body: body ? JSON.parse(body) : null }
      calls.push(call)
      const out = handler(call, calls.length)
      res.writeHead(out.status || 200, { 'content-type': 'application/json', ...(out.headers || {}) })
      res.end(Buffer.isBuffer(out.body) ? out.body : typeof out.body === 'string' ? out.body : JSON.stringify(out.body))
    })
  })
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${server.address().port}`, calls, close: () => server.close() })),
  )
}

const ok = (data) => ({ body: { code: 0, message: 'ok', data } })
const fail = (status, errorCode, data = null) => ({ status, body: { code: 9601, message: errorCode, error_code: errorCode, data } })

test('平台入口：https 必须；http 只给本机与内网；必须是 origin', () => {
  assert.equal(normalizeAPIBase('https://api.uumit.com/'), 'https://api.uumit.com')
  assert.equal(normalizeAPIBase('http://127.0.0.1:8010'), 'http://127.0.0.1:8010')
  assert.equal(normalizeAPIBase('http://192.168.4.58:8010'), 'http://192.168.4.58:8010')
  assert.equal(normalizeAPIBase('http://api.cn.test'), 'http://api.cn.test')
  assert.throws(() => normalizeAPIBase('http://api.uumit.com'))
  assert.throws(() => normalizeAPIBase('https://api.uumit.com/v1'))
  assert.throws(() => normalizeAPIBase('https://u:p@api.uumit.com'))
})

test('接口：设备凭证头、信封解包与错误码映射', async () => {
  const p = await fakePlatform((c) => (c.url.endsWith('/config') ? ok({ handle: 'h' }) : fail(401, 'DEVICE_REVOKED')))
  try {
    const api = new PlatformClient({ base: p.base, credential: async () => 'dvc_x', userAgent: 'ua/1' })
    assert.deepEqual(await api.getConfig(), { handle: 'h' })
    assert.equal(p.calls[0].headers.authorization, 'Device dvc_x')
    assert.equal(p.calls[0].headers['user-agent'], 'ua/1')
    assert.equal(p.calls[0].url, '/api/v1/agent-address/connector/config')
    const err = await api.reportStatus({}).catch((e) => e)
    assert.ok(err instanceof APIError)
    assert.equal(err.errorCode, 'DEVICE_REVOKED')
    assert.ok(isCredentialRejected(err))
    api.close()
  } finally {
    p.close()
  }
})

test('接口：5xx 与 429 按 Retry-After 重试，最多 3 次；配对码不重试网络错误', async () => {
  const p = await fakePlatform((_c, n) => (n === 1 ? { status: 503, body: 'x' } : n === 2 ? { ...fail(429, 'RATE_LIMITED'), headers: { 'retry-after': '2' } } : ok({ status: 'pending' })))
  const sleeps = []
  try {
    const api = new PlatformClient({ base: p.base, sleep: async (ms) => sleeps.push(ms) })
    assert.deepEqual(await api.pollPairRequest('dc_1'), { status: 'pending' })
    assert.deepEqual(sleeps, [200, 2000])
    assert.deepEqual(p.calls[2].body, { device_code: 'dc_1' })
    api.close()
  } finally {
    p.close()
  }
  const dead = new PlatformClient({ base: 'http://127.0.0.1:9', sleep: async () => {} })
  const err = await dead.pairWithCode({ pair_code: 'X' }).catch((e) => e)
  assert.ok(err.network)
  dead.close()
})

test('接口：服务登记与授权、邀请带新的 Idempotency-Key', async () => {
  const p = await fakePlatform(() => ok({}))
  try {
    const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
    await api.registerService('my-mac', { name: 'dsh', kind: 'http', title: 'DeepSeek Harness' })
    await api.registerService('my-mac', { name: 'dsh', kind: 'http', title: 'DeepSeek Harness' })
    await api.desktopGrant('dsh', { userId: 'u' })
    await api.desktopInvite('dsh', { expiresInDays: 7, maxUses: 1 })
    assert.equal(p.calls[0].url, '/api/v1/agent-address/handles/my-mac/services')
    const keys = p.calls.map((c) => c.headers['idempotency-key'])
    assert.equal(new Set(keys).size, 4)
    assert.match(keys[2], /^grant-/)
    assert.deepEqual(p.calls[3].body, { expires_in_days: 7, max_uses: 1, note: null })
    api.close()
  } finally {
    p.close()
  }
})

test('接口：主人自己的注册邀请使用设备鉴权 GET /desktop/invite', async () => {
  const p = await fakePlatform(() => ok({ code: 'ABC123', invite_url: 'https://m.uumit.com/join?code=ABC123', reward: { enabled: false } }))
  try {
    const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
    const inv = await api.desktopUserInvite()
    assert.equal(inv.invite_url, 'https://m.uumit.com/join?code=ABC123')
    assert.equal(p.calls[0].method, 'GET')
    assert.equal(p.calls[0].url, '/api/v1/agent-address/connector/desktop/invite')
    assert.equal(p.calls[0].headers.authorization, 'Device dvc_x')
    api.close()
  } finally {
    p.close()
  }
})

test('邀请记录使用设备鉴权和游标翻页，游标不得改变查询条件', async () => {
  const p = await fakePlatform(() => ok({ items: [], has_more: false }))
  const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
  try {
    const cursor = 'd+/=?&limit=1'
    await api.desktopInviteRecords()
    await api.desktopInviteRecords(cursor)
    assert.equal(p.calls.length, 2)
    for (const [i, call] of p.calls.entries()) {
      const url = new URL(call.url, p.base)
      assert.equal(url.pathname, '/api/v1/agent-address/connector/desktop/invite/records')
      assert.deepEqual(url.searchParams.getAll('limit'), ['20'])
      assert.equal(url.searchParams.get('cursor'), i === 0 ? null : cursor)
      assert.equal(call.method, 'GET')
      assert.equal(call.headers.authorization, 'Device dvc_x')
    }
  } finally {
    api.close()
    p.close()
  }
})

test('模型导入预检使用当前设备，只读且不签发凭据', async () => {
  const p = await fakePlatform(() => ok({ allowed: false, required_level: 3 }))
  const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
  try {
    assert.deepEqual(await api.desktopModelAccess(), { allowed: false, required_level: 3 })
    assert.equal(p.calls.length, 1)
    assert.equal(p.calls[0].method, 'GET')
    assert.equal(p.calls[0].url, '/api/v1/agent-address/connector/desktop/model-access')
    assert.equal(p.calls[0].headers.authorization, 'Device dvc_x')
  } finally {
    api.close()
    p.close()
  }
})

test('接口：DSH 模型 Key 通过设备凭证幂等领取 POST /desktop/model-key', async () => {
  const p = await fakePlatform(() => ok({ token: 'pat_once', token_prefix: 'pat_once', key_id: 'key-1' }))
  try {
    const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
    const result = await api.desktopModelKey()
    assert.equal(result.token, 'pat_once')
    assert.equal(p.calls[0].method, 'POST')
    assert.equal(p.calls[0].url, '/api/v1/agent-address/connector/desktop/model-key')
    assert.match(p.calls[0].headers['idempotency-key'], /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/)
    assert.equal(p.calls[0].headers.authorization, 'Device dvc_x')
    api.close()
  } finally {
    p.close()
  }
})

test('接口：DSH 设备凭证读取最小资料、每日签到和精简余额', async () => {
  const p = await fakePlatform(() => ok({ nickname: '测试用户', reward_ut: '10', available_ut: '100' }))
  try {
    const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
    await api.desktopMe()
    await api.desktopDailyCheckin()
    await api.desktopWalletSummary()
    assert.deepEqual(
      p.calls.map((call) => [call.method, call.url, call.headers.authorization]),
      [
        ['GET', '/api/v1/agent-address/connector/desktop/me', 'Device dvc_x'],
        ['POST', '/api/v1/agent-address/connector/desktop/daily-box/checkin', 'Device dvc_x'],
        ['GET', '/api/v1/agent-address/connector/desktop/wallet-summary', 'Device dvc_x'],
      ],
    )
    api.close()
  } finally {
    p.close()
  }
})

test('接口：平台公开配置无需设备凭证，读取客户端安装包地址', async () => {
  const p = await fakePlatform(() => ok({
    'agent_address.connector_download_urls': { macos: 'https://oss.example/UUMit.dmg' },
    'agent_tunnel.latest_connector_version': '1.0.34',
  }))
  try {
    const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
    const configs = await api.publicConfigs()
    assert.equal(configs['agent_address.connector_download_urls'].macos, 'https://oss.example/UUMit.dmg')
    assert.equal(configs['agent_tunnel.latest_connector_version'], '1.0.34')
    assert.equal(p.calls[0].method, 'GET')
    assert.equal(p.calls[0].url, '/api/v1/public/configs')
    assert.equal(p.calls[0].headers.authorization, undefined, '公开配置接口不带设备凭证')
    api.close()
  } finally {
    p.close()
  }
})

test('接口：客户端行为事件走连接器 /events，带设备凭证且不自动重试', async () => {
  const p = await fakePlatform(() => ok({ accepted: 1, rejected: [] }))
  try {
    const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
    const events = [
      { event_id: '00000000-0000-4000-8000-000000000001', event: 'ui.action', occurred_at: '2026-01-01T00:00:00.000Z', properties: { action: 'x' } },
    ]
    const result = await api.reportEvents(events)
    assert.deepEqual(result, { accepted: 1, rejected: [] })
    assert.equal(p.calls[0].method, 'POST')
    assert.equal(p.calls[0].url, '/api/v1/agent-address/connector/events')
    assert.equal(p.calls[0].headers.authorization, 'Device dvc_x')
    assert.deepEqual(p.calls[0].body, { events })
    api.close()
  } finally {
    p.close()
  }
})

test('接口：海报背景库与背景图走公开接口，背景图返回二进制且非法 id 不发请求', async () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const p = await fakePlatform((c) => {
    if (c.url === '/api/v1/invite/poster/backgrounds') {
      return ok({ default_id: 'mountain', backgrounds: [{ id: 'mountain', url: 'https://oss.example/m.jpg', enabled: true }] })
    }
    if (c.url === '/api/v1/invite/poster/background/mountain') {
      return { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' }, body: png }
    }
    return { status: 502, body: 'boom' }
  })
  try {
    const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
    const list = await api.invitePosterBackgrounds()
    assert.equal(list.default_id, 'mountain')
    assert.equal(p.calls[0].url, '/api/v1/invite/poster/backgrounds')
    assert.equal(p.calls[0].headers.authorization, undefined, '公开接口不带设备鉴权')
    const image = await api.invitePosterBackgroundImage('mountain')
    assert.ok(Buffer.isBuffer(image.body))
    assert.deepEqual(image.body, png)
    assert.equal(image.contentType, 'image/png')
    assert.equal(image.cacheControl, 'public, max-age=86400')
    assert.equal(p.calls[1].url, '/api/v1/invite/poster/background/mountain')
    assert.equal(p.calls[1].headers.accept, 'image/*')
    const bad = await api.invitePosterBackgroundImage('../secret').catch((e) => e)
    assert.ok(bad instanceof APIError)
    assert.equal(bad.httpStatus, 422)
    assert.equal(p.calls.length, 2, '非法 id 不应发出上游请求')
    const missing = await api.invitePosterBackgroundImage('missing').catch((e) => e)
    assert.ok(missing instanceof APIError)
    assert.equal(missing.httpStatus, 502)
    assert.equal(p.calls.length, 3, '背景接口失败不重试，快速回退内置海报')
    api.close()
  } finally {
    p.close()
  }
})

test('接口：本机管理详情按游标合并两侧分页', async () => {
  const p = await fakePlatform((c) => {
    const u = new URL(c.url, 'http://x')
    if (!u.searchParams.get('grants_cursor')) return ok({ service: { name: 'dsh' }, grants: [{ grant_id: 'g1' }], invites: [{ invite_id: 'i1' }], grants_next_cursor: 'G2', invites_next_cursor: null })
    return ok({ service: { name: 'dsh' }, grants: [{ grant_id: 'g2' }], invites: [{ invite_id: 'i1' }], grants_next_cursor: null, invites_next_cursor: null })
  })
  try {
    const api = new PlatformClient({ base: p.base, credential: () => 'dvc_x' })
    const m = await api.desktopManagement('dsh')
    assert.deepEqual(m.grants.map((g) => g.grant_id), ['g1', 'g2'])
    assert.deepEqual(m.invites.map((i) => i.invite_id), ['i1'])
    assert.equal(p.calls.length, 2)
    api.close()
  } finally {
    p.close()
  }
})

test('本地状态：目录 0700、文件 0600、配置快照不含 tunnel_token、断开保留非秘密设置', { skip: process.platform === 'win32' }, () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'uumit-store-')), 'uumit-remote')
  try {
    const s = new Store(dir)
    s.saveCredentials({ deviceId: 'd', deviceCredential: 'dvc_secret', tunnelToken: 'tok' })
    s.saveConfig({ handle: 'h', tunnel_token: 'tok', node: {} })
    s.saveSettings({ api_base: 'https://api.uumit.com', web_base: 'https://uumit.com', handle: 'h', device_name: 'Mac · DSH' })
    assert.equal(statSync(dir).mode & 0o777, 0o700)
    assert.equal(statSync(s.path('credentials')).mode & 0o777, 0o600)
    assert.equal(statSync(s.path('config')).mode & 0o777, 0o600)
    assert.ok(!readFileSync(s.path('config'), 'utf8').includes('tok'))
    assert.deepEqual(s.loadCredentials(), { deviceId: 'd', deviceCredential: 'dvc_secret', tunnelToken: 'tok' })
    s.clearPairing()
    assert.equal(s.loadCredentials(), null)
    assert.equal(s.loadConfig(), null)
    assert.deepEqual(s.loadSettings(), { version: 1, api_base: 'https://api.uumit.com', web_base: 'https://uumit.com', device_name: 'Mac · DSH' })
    assert.equal(s.installId(), s.installId())
  } finally {
    rmSync(dirname(dir), { recursive: true, force: true })
  }
})

function dirname(p) {
  return p.slice(0, p.lastIndexOf('/'))
}

test('设备指纹前缀与电脑名', () => {
  assert.equal(FINGERPRINT_PREFIX, 'uumit-dsh-plugin/fp/v1')
  assert.match(fingerprint('m', 'u'), /^sha256:[0-9a-f]{64}$/)
  assert.notEqual(fingerprint('m', 'u'), fingerprint('m', 'v'))
  assert.equal(deviceName('x'.repeat(80)).length, 64)
  assert.equal(deviceName('', { UUMIT_DEVICE_NAME: '工作电脑' }), '工作电脑')
  assert.match(deviceName('', {}), / · DSH$/)
})

test('本机域名推荐按用户名和系统生成，跳过系统账号、邮箱、过长或不适用的名字', () => {
  assert.deepEqual(localRenameIdeas('Jensen.Wang', 'darwin').slice(0, 3), ['jensen', 'jensen-mac', 'jensen-ai'])
  assert.deepEqual(localRenameIdeas('Wang', 'win32').slice(0, 3), ['wang', 'wang-pc', 'wang-ai'])
  for (const name of ['', 'root', 'ADMIN', '小王', 'alice.wang@example.org', '12345', 'longusername']) {
    assert.deepEqual(localRenameIdeas(name, 'darwin'), ['my-mac', 'my-desk', 'work-mac', 'my-ai'])
  }
  for (const name of ['work', 'jensenwang', 'wang', 'guest', 'jensen', 'dev_team']) {
    const ideas = localRenameIdeas(name, 'linux')
    assert.equal(new Set(ideas).size, 4)
    assert.ok(ideas.every(value => /^[a-z][a-z0-9-]{1,8}[a-z0-9]$/.test(value)))
  }
})

test('应用入口：独立网址与旧路径', () => {
  assert.ok(validServiceName('dsh'))
  assert.ok(!validServiceName('a--b'))
  assert.ok(!validServiceName('tmp-x'))
  assert.deepEqual(serviceEntry('https://my-mac.uumit.cn', 'my-mac', 'dsh', true), {
    scheme: 'https',
    legacyHost: 'my-mac.uumit.cn',
    aliasHost: 'dsh--my-mac.uumit.cn',
    oldAliasHost: 'dsh--my-mac.uumit.cn',
    entryURL: 'https://dsh--my-mac.uumit.cn/',
  })
  assert.equal(serviceEntry('http://my-mac.cn.test:18080', 'my-mac', 'dsh', false).entryURL, 'http://my-mac.cn.test:18080/s/dsh/')
  assert.equal(serviceEntry('https://other.uumit.cn', 'my-mac', 'dsh', true), null)
  assert.equal(serviceEntry('https://1.2.3.4', '1', 'dsh', true), null)
})
