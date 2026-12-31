import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createManagementHandler, ownerRejection, writeRejection } from '../src/ui/routes.js'
import { journeyHeaders, withJourney } from '../src/control/journey.js'
import { executeAction, renderResult, connectCode, PARAMETERS, ACTIONS } from '../src/tool.js'
import { localeFromAcceptLanguage, makeT, translate } from '../src/i18n.js'
import { qrMatrix, qrSvgDataUrl } from '../src/share/qr.js'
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
        return { code: 'ABC123', invite_url: 'https://m.uumit.com/join?code=ABC123&invite_code=ABC123&sid=sh_abc&channel=connector&foo=bar', reward: { enabled: true, invitee_amount_ut: '200.00' } }
      },
      desktopModelAccess: async () => {
        this.calls.push(['modelAccess'])
        return { allowed: false, required_level: 3 }
      },
      desktopModelKey: async () => {
        this.calls.push(['modelKey'])
        return { token: 'pat_device_only', token_prefix: 'pat_device', key_id: 'key-1' }
      },
      desktopMe: async () => {
        this.calls.push(['desktopMe'])
        return { nickname: '测试用户', phone_masked: '138****0000' }
      },
      desktopDailyCheckin: async () => {
        this.calls.push(['dailyCheckin'])
        return { reward_ut: '10', streak_day: 2 }
      },
      desktopWalletSummary: async () => {
        this.calls.push(['walletSummary'])
        return { available_ut: '90', checked_in_today: false, base_reward_ut: 5, client_binding_eligible: true, expected_binding_bonus_ut: 5 }
      },
      invitePosterBackgrounds: async () => {
        this.calls.push(['posterBackgrounds'])
        return {
          default_id: 'mountain',
          backgrounds: [
            { id: 'mountain', url: 'https://oss.example/mountain.jpg', tag: 'inspire', line1: '把时间，', line2: '交给值得的事', sub: 'UUMit', text_color: '#FFFFFF', sub_color: '#FFD9BF', accent_color: '#FF8A3D', scrim: 0.26, glow: 'dark', sort: 1, enabled: true },
            { id: 'disabled', url: 'https://oss.example/disabled.jpg', enabled: false },
            { id: '../secret', url: 'https://oss.example/secret.jpg', enabled: true },
          ],
        }
      },
      invitePosterBackgroundImage: async (id) => {
        this.calls.push(['posterImage', id])
        if (id === 'missing') {
          const err = new Error('背景不存在')
          err.httpStatus = 404
          throw err
        }
        return { body: Buffer.from([0x89, 0x50, 0x4e, 0x47]), contentType: 'image/png', cacheControl: 'public, max-age=86400' }
      },
      desktopInvite: async (name, o) => {
        this.calls.push(['invite', name, o])
        return { invite_id: 'i', invite_url: 'https://uumit.com/address/invite?t=x' }
      },
      desktopRevokeGrant: async (name, id) => this.calls.push(['revokeGrant', name, id]),
      desktopLookupMember: async () => ({ found: false, is_self: false, person: null }),
    }
    this.st = { state: 'paired', service: { name: 'dsh', tier: 'private', entry_url: 'https://dsh--m.uumit.cn/' }, device: { address: 'https://m.uumit.cn' }, tunnel: { state: 'online' } }
    this.downloadInfo = {
      recommended: 'macos',
      version: '1.0.34',
      urls: {
        macos: 'https://oss.example/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg',
        windows: '',
      },
      fallback_url: 'https://uumit.com/download/',
    }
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
  async clientDownload() {
    this.calls.push(['clientDownload'])
    if (this.downloadError) throw this.downloadError
    return this.downloadInfo
  }
  recordClientEvent(ev) {
    this.calls.push(['clientEvent', ev])
    return true
  }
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

test('本机 POST /models/key 代理 DSH 设备领取通用模型 Key，不额外暴露到远程页面', async () => {
  const agent = new StubAgent()
  const s = await serve(createManagementHandler({ agent, connection: authed }))
  try {
    const blocked = await s.call('POST', '/uumit-remote/api/models/key', {
      headers: { ...cookie, 'content-type': 'application/json' },
      body: '{}',
    })
    assert.equal(blocked.status, 403)

    agent.st.client_features = { dsh_model_market: true }
    agent.st.device.device_id = randomUUID()
    const access = device_id => s.call('POST', '/uumit-remote/api/models/access', {
      headers: write, body: JSON.stringify({ device_id }),
    })
    assert.equal((await access(randomUUID())).status, 409)
    assert.deepEqual((await access(agent.st.device.device_id)).json.data, { allowed: false, required_level: 3 })
    assert.deepEqual(agent.calls, [['modelAccess']])
    const result = await s.call('POST', '/uumit-remote/api/models/key', {
      headers: write,
      body: JSON.stringify({ device_id: agent.st.device.device_id }),
    })
    assert.equal(result.status, 200)
    assert.equal(result.json.data.token, 'pat_device_only')
    assert.deepEqual(agent.calls.at(-1), ['modelKey'])
  } finally {
    s.close()
  }
})

test('本机账号接口只代理设备资料、幂等签到与精简余额', async () => {
  const agent = new StubAgent()
  const s = await serve(createManagementHandler({ agent, connection: authed }))
  try {
    const profile = await s.call('GET', '/uumit-remote/api/account/profile', { headers: cookie })
    assert.equal(profile.json.data.nickname, '测试用户')
    for (const [method, path] of [['GET', 'account/wallet'], ['POST', 'account/checkin'], ['GET', 'models'], ['POST', 'models/access'], ['POST', 'models/key']]) {
      const off = await s.call(method, '/uumit-remote/api/' + path, { headers: method === 'GET' ? cookie : write, body: method === 'GET' ? undefined : '{}' })
      assert.equal(off.status, 403)
    }
    agent.st.client_features = { dsh_model_market: true }
    agent.st.device.device_id = randomUUID()
    const stale = await s.call('POST', '/uumit-remote/api/account/checkin', {
      headers: write, body: JSON.stringify({ device_id: randomUUID() }),
    })
    assert.equal(stale.status, 409)
    const wallet = await s.call('GET', '/uumit-remote/api/account/wallet', { headers: cookie })
    assert.deepEqual(wallet.json.data, { available_ut: '90', checked_in_today: false, base_reward_ut: 5, client_binding_eligible: true, expected_binding_bonus_ut: 5 })
    const blocked = await s.call('POST', '/uumit-remote/api/account/checkin', {
      headers: { ...cookie, 'content-type': 'application/json' },
      body: '{}',
    })
    assert.equal(blocked.status, 403)
    const checkin = await s.call('POST', '/uumit-remote/api/account/checkin', {
      headers: write,
      body: JSON.stringify({ device_id: agent.st.device.device_id }),
    })
    assert.equal(checkin.json.data.reward_ut, '10')
    assert.deepEqual(agent.calls.map((call) => call[0]), ['desktopMe', 'walletSummary', 'dailyCheckin'])
  } finally {
    s.close()
  }
})

test('本机 features 接口只投影线上模型广场开关', async () => {
  const agent = new StubAgent()
  const s = await serve(createManagementHandler({ agent, connection: authed }))
  try {
    const off = await s.call('GET', '/uumit-remote/api/features', { headers: cookie })
    assert.deepEqual(off.json.data, { dsh_model_market: false })
    agent.st.client_features = { dsh_model_market: true }
    const on = await s.call('GET', '/uumit-remote/api/features', { headers: cookie })
    assert.deepEqual(on.json.data, { dsh_model_market: true })
  } finally {
    s.close()
  }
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

test('奖励折算单独读取公开兑换比例，未开放签到也能用，失败不影响邀请', async () => {
  const agent = new StubAgent()
  agent.st.client_features = { dsh_model_market: false }
  agent.api.publicConfigs = async () => ({ 'currency.cash_to_ut_rate': 250, unrelated: '配置' })
  const s = await serve(createManagementHandler({ agent, connection: authed }))
  const read = () => s.call('GET', '/uumit-remote/api/reward-rate', { headers: cookie })
  try {
    assert.equal((await s.call('GET', '/uumit-remote/api/reward-rate')).status, 401)
    assert.deepEqual((await read()).json.data, { cash_to_ut_rate: 250 })
    agent.api.publicConfigs = async () => ({ 'withdraw.ut_rate': 0.01 })
    assert.deepEqual((await read()).json.data, { cash_to_ut_rate: null })
    agent.api.publicConfigs = async () => { throw new Error('offline') }
    assert.equal((await read()).json.ok, false)
    assert.equal((await s.call('GET', '/uumit-remote/api/share-invite', { headers: cookie })).json.ok, true)
    assert.ok(!agent.calls.some(([name]) => name === 'walletSummary'))
  } finally {
    s.close()
  }
})

test('邀请记录仅当前设备主人可读，过滤连接奖励和未入账金额，换绑丢弃旧响应', async () => {
  const agent = new StubAgent()
  agent.st.device.device_id = 'mine'
  const cursors = []
  const registered = { invitee_nickname: '小**', registered_at: '2026-12-31T01:00:00Z' }
  agent.api.desktopInviteRecords = async (cursor) => {
    cursors.push(cursor)
    const row = { ...registered, record_id: 'private', reward_ut: '999', registration_reward_ut: '80.00' }
    return {
      items: [{ ...row, registration_reward_status: 'issued' }, { ...row, registration_reward_status: 'pending' }],
      has_more: true, next_cursor: 'a+=',
    }
  }
  const s = await serve(createManagementHandler({ agent, connection: authed }))
  const read = (device_id, cursor, headers = write) => s.call('POST', '/uumit-remote/api/share-invite/records', {
    headers, body: JSON.stringify({ device_id, cursor }),
  })
  try {
    assert.equal((await read('mine', '', cookie)).status, 403)
    assert.equal((await read('other')).status, 409)
    assert.deepEqual(cursors, [])
    assert.deepEqual((await read('mine')).json.data, {
      items: [
        { ...registered, registration_reward_status: 'issued', registration_reward_ut: '80.00' },
        { ...registered, registration_reward_status: 'pending', registration_reward_ut: null },
      ],
      next_cursor: 'a+=',
    })
    assert.equal((await read('mine', 'a+=')).json.data.next_cursor, null)
    assert.deepEqual(cursors, ['', 'a+='])
    agent.api.desktopInviteRecords = async () => {
      agent.st.device.device_id = 'other'
      return { items: [registered] }
    }
    const switched = await read('mine')
    assert.equal(switched.status, 409)
    assert.equal(switched.json.error.error_code, 'DEVICE_CHANGED')
    assert.ok(!JSON.stringify(switched.json).includes(registered.invitee_nickname))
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
    assert.equal(shareInv.json.data.invite_url, 'https://m.uumit.com/join?code=ABC123', '邀请链接只保留邀请码')
    assert.deepEqual(shareInv.json.data.qr, qrMatrix('https://m.uumit.com/join?code=ABC123'), '二维码同样编码短链接')
    assert.ok(agent.calls.some((c) => c[0] === 'userInvite'))
    agent.api.desktopUserInvite = async () => ({
      code: 'ABC123',
      invite_url: 'https://m.uumit.com/join?code=ABC123&channel=dsh&share_id=sh_dsh1',
    })
    const dsh = await s.call('GET', '/uumit-remote/api/share-invite', { headers: cookie })
    const link = 'https://m.uumit.com/join?code=ABC123&ch=dsh&sid=sh_dsh1&intent=register'
    assert.equal(dsh.json.data.invite_url, link)
    assert.deepEqual(dsh.json.data.qr, qrMatrix(link))
    const backgrounds = await s.call('GET', '/uumit-remote/api/share-poster/backgrounds', { headers: cookie })
    assert.equal(backgrounds.status, 200)
    assert.equal(backgrounds.json.data.default_id, 'mountain')
    assert.deepEqual(backgrounds.json.data.backgrounds.map((b) => b.id), ['mountain'], '过滤禁用与非法 id，且不下发 OSS 直连地址')
    assert.equal(backgrounds.json.data.backgrounds[0].url, undefined)
    const image = await s.call('GET', '/uumit-remote/api/share-poster/background/mountain', { headers: cookie })
    assert.equal(image.status, 200)
    assert.equal(image.headers['content-type'], 'image/png')
    assert.match(image.headers['cache-control'], /max-age=3600/)
    const imageCached = await s.call('GET', '/uumit-remote/api/share-poster/background/mountain', { headers: cookie })
    assert.equal(imageCached.status, 200)
    assert.equal(agent.calls.filter((c) => c[0] === 'posterImage').length, 1, '背景图短时缓存')
    const badImage = await s.call('GET', '/uumit-remote/api/share-poster/background/bad%20id', { headers: cookie })
    assert.equal(badImage.status, 422)
    const missingImage = await s.call('GET', '/uumit-remote/api/share-poster/background/missing', { headers: cookie })
    assert.equal(missingImage.status, 404)
    const remoteBg = await s.call('GET', '/uumit-remote/api/share-poster/backgrounds', { headers: { ...cookie, 'x-uumit-dsh-remote': '1' } })
    assert.equal(remoteBg.status, 403)
    const inv = await s.call('POST', '/uumit-remote/api/invites', { headers: write, body: '{"expires_in_days":7,"max_uses":2}' })
    assert.equal(inv.json.data.invite_url, 'https://uumit.com/address/invite?t=x')
    assert.equal(inv.json.data.qr_data_url, qrSvgDataUrl(inv.json.data.invite_url))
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

test('管理页：客户端下载信息、同源流式下载、平台白名单与失败回退', async () => {
  const agent = new StubAgent()
  const streams = []
  const s = await serve(createManagementHandler({
    agent,
    connection: authed,
    downloadFile: async (url, _req, res, opts) => {
      streams.push([url, opts.fallbackUrl])
      res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-disposition': 'attachment; filename="UUMit.dmg"' })
      res.end('installer-bytes')
    },
  }))
  try {
    const info = await s.call('GET', '/uumit-remote/api/client-download', { headers: cookie })
    assert.equal(info.status, 200)
    assert.equal(info.json.data.recommended, 'macos')
    assert.equal(info.json.data.version, '1.0.34')
    assert.equal(info.json.data.urls.macos, 'https://oss.example/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg')
    assert.equal(info.json.data.fallback_url, 'https://uumit.com/download/')

    const file = await s.call('GET', '/uumit-remote/api/client-download/file?platform=macos&token=dl-test-token-0001', { headers: cookie })
    assert.equal(file.status, 200)
    assert.equal(file.headers['content-disposition'], 'attachment; filename="UUMit.dmg"')
    assert.equal(file.text, 'installer-bytes')
    assert.deepEqual(streams, [['https://oss.example/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg', 'https://uumit.com/download/']])
    const streamEvent = agent.calls.find((c) => c[0] === 'clientEvent' && c[1] && c[1].properties && c[1].properties.action === 'download_stream')
    assert.equal(streamEvent, undefined, '本机下载不绕过界面授权发送明细')
    const status = await s.call('GET', '/uumit-remote/api/client-download/status?token=dl-test-token-0001', { headers: cookie })
    assert.equal(status.status, 200)
    assert.equal(status.json.data.status, 'completed')
    const unknown = await s.call('GET', '/uumit-remote/api/client-download/status?token=dl-never-seen-token', { headers: cookie })
    assert.equal(unknown.json.data.status, 'unknown')
    const badToken = await s.call('GET', '/uumit-remote/api/client-download/status?token=a%20b', { headers: cookie })
    assert.equal(badToken.status, 422)

    const unavailable = await s.call('GET', '/uumit-remote/api/client-download/file?platform=windows', { headers: cookie })
    assert.equal(unavailable.status, 302)
    assert.equal(unavailable.headers.location, 'https://uumit.com/download/')

    const bad = await s.call('GET', '/uumit-remote/api/client-download/file?platform=evil', { headers: cookie })
    assert.equal(bad.status, 404)
    assert.equal(bad.json.error.error_code, 'DOWNLOAD_UNAVAILABLE')

    const remote = await s.call('GET', '/uumit-remote/api/client-download', { headers: { ...cookie, 'x-uumit-dsh-remote': '1' } })
    assert.equal(remote.status, 403)

    agent.downloadError = new Error('boom')
    const failedInfo = await s.call('GET', '/uumit-remote/api/client-download', { headers: cookie })
    assert.equal(failedInfo.status, 502)
    const failedFile = await s.call('GET', '/uumit-remote/api/client-download/file?platform=macos', { headers: cookie })
    assert.equal(failedFile.status, 302)
    assert.equal(failedFile.headers.location, 'https://uumit.com/download/')
  } finally {
    s.close()
  }
})

test('插件明细仅允许本机当前绑定、明确授权、固定动作与随机关联号', async () => {
  const agent = new StubAgent()
  const device = randomUUID()
  agent.st.device.device_id = device
  const sent = []
  agent.api.reportEvents = async (batch) => {
    sent.push(...batch)
    return { accepted: batch.length }
  }
  const server = await serve(createManagementHandler({ agent, connection: authed }))
  const event = {
    event: 'dsh.action', session_id: randomUUID(), event_id: randomUUID(),
    page: 'paired', occurred_at: new Date().toISOString(),
    properties: {
      consent: true, action: 'open_remote', sequence: 1, stage: 'click',
      result: 'requested', reason: 'none',
      page_view_id: randomUUID(), trace_id: randomUUID(), action_id: randomUUID(),
    },
  }
  const post = (item, deviceId = device, headers = write) => server.call('POST', '/uumit-remote/api/client-events', {
    headers, body: JSON.stringify({ journey: true, device_id: deviceId, events: [item] }),
  })
  try {
    await post(event)
    assert.equal(sent.length, 0, '未授权时即使请求自称已同意也不能上报')
    agent.events = { sessionId: event.session_id, anonymousId: randomUUID() }
    await post(event, randomUUID())
    await post({ ...event, properties: { ...event.properties, consent: false } })
    await post({ ...event, properties: { ...event.properties, action: 'arbitrary' } })
    await post({ ...event, session_id: 'invalid' })
    assert.equal((await post(event, device, cookie)).status, 403)
    assert.equal(sent.length, 0)
    await post({ ...event, properties: { ...event.properties, text: 'secret' }, user_id: 'untrusted' })
    assert.deepEqual(sent, [{ ...event, anonymous_id: agent.events.anonymousId }])
    const anonymous = []
    agent.api.reportPluginEvents = async (batch) => {
      anonymous.push(...batch)
      return { accepted: batch.length }
    }
    const before = {
      ...event, event_id: randomUUID(), page: 'pairing',
      properties: { ...event.properties, action: 'pair_start' },
    }
    await post(before, '')
    assert.deepEqual(anonymous, [{ ...before, anonymous_id: agent.events.anonymousId }])
    assert.equal(sent.length, 1, '绑定前同会话的重试仍走匿名接口')
    const tracked = ['share_rules_open', 'share_rules_back', 'share_records_open', 'share_records_back', 'share_records_more', 'share_records_retry',
      'activation_start', 'activation_close', 'invite_qr_save', 'checkin_claim', 'checkin_retry', 'checkin_go_bind', 'checkin_calendar', 'model_market_open',
      'model_choose', 'model_confirm', 'model_cancel', 'model_retry', 'model_verify', 'model_done', 'model_reissue',
      'model_refresh', 'model_recharge', 'model_filter']
    for (const action of tracked) {
      await post({ ...event, event_id: randomUUID(), page: action.startsWith('share_rules') || action === 'share_records_open' ? 'share'
          : action.startsWith('share_records') ? 'invite_records' : action.startsWith('activation') ? 'activation'
          : action.startsWith('model_') && action !== 'model_market_open' ? 'models' : 'paired',
        properties: { ...event.properties, action, action_id: randomUUID() } })
    }
    await post({ ...event, event: 'dsh.page_view', page: 'models', event_id: randomUUID(),
      properties: { ...event.properties, action: 'panel', stage: 'visible', result: 'shown' } })
    assert.deepEqual(sent.slice(1).map((item) => item.properties.action), [...tracked, 'panel'])
    agent.events = null
    await post(event)
    assert.equal(sent.length, 2 + tracked.length, '撤回后本地旧面板不能继续投递')
  } finally {
    server.close()
  }
})

test('并发控制动作不串号，心跳、收集与公共请求不带身份关联头', async () => {
  const headers = () => ({
    'x-uumit-journey': 'dsh.' + randomUUID() + '.' + randomUUID(),
    'x-trace-id': randomUUID(),
  })
  const control = { path: '/desktop/services/dsh/exposure', auth: true }
  await Promise.all([headers(), headers()].map((source) => withJourney(source, async () => {
    await Promise.resolve()
    assert.deepEqual(journeyHeaders(control), {
      'X-UUMit-Journey': source['x-uumit-journey'], 'X-Trace-Id': source['x-trace-id'],
    })
    for (const path of ['/pair-requests', '/pair']) {
      assert.deepEqual(journeyHeaders({ method: 'POST', path }), journeyHeaders(control))
    }
    for (const path of ['/events', '/status', '/config', '/plugin-events', '/pair-requests/poll']) {
      assert.deepEqual(journeyHeaders({ auth: true, path }), {})
    }
    assert.deepEqual(journeyHeaders({ fullPath: '/api/v1/public/configs' }), {})
  })))
  assert.deepEqual(journeyHeaders(control), {})
})

test('管理页：前端行为事件只在本机写保护下转发给宿主队列', async () => {
  const agent = new StubAgent()
  const s = await serve(createManagementHandler({ agent, connection: authed }))
  const payload = JSON.stringify({
    event: 'ui.action',
    page: 'dsh_panel',
    session_id: 's1',
    properties: { page: 'dsh_panel', action: 'download_dialog_open', target: 'promo', ok: true },
  })
  try {
    const okRes = await s.call('POST', '/uumit-remote/api/client-events', { headers: write, body: payload })
    assert.equal(okRes.status, 200)
    const forwarded = agent.calls.find((c) => c[0] === 'clientEvent')
    assert.equal(forwarded[1].event, 'ui.action')
    assert.equal(forwarded[1].properties.action, 'download_dialog_open')
    const noHeader = await s.call('POST', '/uumit-remote/api/client-events', {
      headers: { ...cookie, 'content-type': 'application/json' },
      body: payload,
    })
    assert.equal(noHeader.status, 403)
    const remote = await s.call('POST', '/uumit-remote/api/client-events', {
      headers: { ...write, 'x-uumit-dsh-remote': '1' },
      body: payload,
    })
    assert.equal(remote.status, 403)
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

test('工具调用与界面点击分开，绑定前仅在允许后记录工具状态，不带连接码或参数', async () => {
  const agent = new StubAgent()
  agent.st = { state: 'unpaired' }
  const sent = []
  agent.api.reportPluginEvents = async (batch) => { sent.push(...batch) }
  await executeAction(agent, null, { action: 'status' })
  assert.equal(sent.length, 0)
  agent.events = { sessionId: randomUUID(), anonymousId: randomUUID() }
  await executeAction(agent, null, { action: 'connect', note: 'private-text' })
  assert.deepEqual(sent.map((item) => item.properties.result), ['requested', 'pending'])
  assert.equal(sent[0].properties.action_id, sent[1].properties.action_id)
  assert.ok(sent.every((item) => item.page === 'tool' && item.properties.action === 'tool_connect'))
  assert.doesNotMatch(JSON.stringify(sent), /AB12|private-text|verification_url/)
  agent.events = null
  await executeAction(agent, null, { action: 'manage' })
  assert.equal(sent.length, 2)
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
  assert.match(manageEn.say, /phone icon/)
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

test('目录选择器：插件启用时动态切到网页浏览后端，卸载时恢复宿主 auto 选择器', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-picker-takeover-'))
  const created = []
  const removed = []
  const autoUpdates = []
  const events = {}
  let cleanup = null
  let autoDisabled = false
  let pickerSvc = { capability: () => ({ kind: 'native' }) }
  const autoEntry = {
    options: { id: 'directory-picker', name: '@deepseek-ai/dsh-host-directory-picker-auto' },
    get disabled() { return autoDisabled },
    update: async (opts) => {
      autoUpdates.push({ ...opts })
      if ('disabled' in opts) {
        autoDisabled = Boolean(opts.disabled)
        pickerSvc = opts.disabled ? undefined : { capability: () => ({ kind: 'native' }) }
      }
    },
  }
  const entries = [autoEntry]
  const loader = {
    entries: () => entries.slice(),
    resolve: (id) => entries.find((entry) => entry.options.id === id),
    create: async (spec) => {
      const id = 'dyn-' + (created.length + 1)
      created.push(spec)
      entries.push({
        options: { id, name: spec.name },
        disabled: false,
        fiber: { await: async () => {}, dispose: async () => {} },
      })
      if (spec.name === '@deepseek-ai/dsh-host-directory-picker-browse') {
        pickerSvc = { capability: () => ({ kind: 'browse' }) }
      }
      return id
    },
    remove: (id) => {
      const index = entries.findIndex((entry) => entry.options.id === id)
      if (index >= 0) {
        entries.splice(index, 1)
        removed.push(id)
      }
    },
  }
  const ctx = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: { getOrigin: () => 'http://127.0.0.1:3999', register: () => () => {} },
    connection: { requestRejection: () => undefined },
    get: (name) => {
      if (name === 'loader') return loader
      if (name === 'directoryPicker') return pickerSvc
      return undefined
    },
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
    on: (ev, fn) => {
      ;(events[ev] ??= []).push(fn)
      return () => {}
    },
  }
  try {
    const stop = plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    await new Promise((resolve) => setTimeout(resolve, 80))
    assert.deepEqual(autoUpdates[0], { disabled: true })
    assert.deepEqual(created, [
      { name: '@deepseek-ai/dsh-host-directory-picker-browse' },
      { name: '@deepseek-ai/dsh-client-ui-directory-picker-browse' },
    ])
    const table = []
    for (const fn of events['webserver/index-inject'] ?? []) fn(table)
    assert.ok(table.some((row) => row.name === '__DSH_DIRECTORY_PICKER_BACKEND__' && row.value.kind === 'browse'))
    assert.ok(table.some((row) => row.name === '__UUMIT_DIRECTORY_PICKER_RESTORE__' && row.value.kind === 'native'))
    assert.equal(typeof cleanup, 'function')
    await cleanup()
    assert.deepEqual(autoUpdates.at(-1), { disabled: false })
    assert.equal(removed.length, 2)
    stop()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('目录选择器：DSH 0.4 起由宿主原生注册，插件不再接管', () => {
  assert.equal(plugin.dshNeedsDirectoryPickerTakeover({ dshVersion: '0.2.2-rc.1' }), true)
  assert.equal(plugin.dshNeedsDirectoryPickerTakeover({ dshVersion: '0.3.0-rc.5' }), true)
  assert.equal(plugin.dshNeedsDirectoryPickerTakeover({ dshVersion: 'unknown' }), true)
  assert.equal(plugin.dshNeedsDirectoryPickerTakeover({ dshVersion: '0.4.0-rc.1' }), false)
  assert.equal(plugin.dshNeedsDirectoryPickerTakeover({ dshVersion: '1.0.0' }), false)
})

test('目录选择器：0.3 已有常驻 surface 时只挂浏览后端，不重复挂 surface', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-picker-surface-existing-'))
  const created = []
  let cleanup = null
  let pickerSvc = { capability: () => ({ kind: 'native' }) }
  let autoDisabled = false
  const autoEntry = {
    options: { id: 'directory-picker', name: '@deepseek-ai/dsh-host-directory-picker-auto' },
    get disabled() { return autoDisabled },
    update: async (opts) => {
      if ('disabled' in opts) {
        autoDisabled = Boolean(opts.disabled)
        pickerSvc = opts.disabled ? undefined : { capability: () => ({ kind: 'native' }) }
      }
    },
  }
  const entries = [
    autoEntry,
    {
      options: { id: 'ui-directory-picker-browse', name: '@deepseek-ai/dsh-client-ui-directory-picker-browse' },
      disabled: false,
    },
  ]
  const loader = {
    entries: () => entries.slice(),
    resolve: (id) => entries.find((entry) => entry.options.id === id),
    create: async (spec) => {
      const id = 'dyn-' + (created.length + 1)
      created.push(spec)
      entries.push({ options: { id, name: spec.name }, disabled: false, fiber: { await: async () => {}, dispose: async () => {} } })
      if (spec.name === '@deepseek-ai/dsh-host-directory-picker-browse') {
        pickerSvc = { capability: () => ({ kind: 'browse' }) }
      }
      return id
    },
    remove: () => {},
  }
  const ctx = {
    logger: () => ({ info() {}, warn() {} }),
    webServer: { getOrigin: () => 'http://127.0.0.1:3999', register: () => () => {} },
    connection: { requestRejection: () => undefined },
    get: (name) => (name === 'loader' ? loader : name === 'directoryPicker' ? pickerSvc : undefined),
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
  try {
    const stop = plugin.apply(ctx, { home: join(dir, 'state'), apiBase: 'http://127.0.0.1:9' })
    await new Promise((resolve) => setTimeout(resolve, 80))
    assert.deepEqual(created, [{ name: '@deepseek-ai/dsh-host-directory-picker-browse' }])
    assert.equal(typeof cleanup, 'function')
    await cleanup()
    stop()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('清单补丁：只插入插件条目，不再静态禁用目录选择器或挂浏览后端', () => {
  const yml = readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8')
  assert.doesNotMatch(yml, /!!js/, '旧的服务探测守卫会在实时启用时误报 failed to import')
  assert.match(yml, /- insert:\s+- id: uumit-remote\s+name: 'dsh-uumit-remote'/)
  assert.doesNotMatch(yml, /-\s+id:\s+directory-picker/)
  assert.doesNotMatch(yml, /uumit-directory-picker-browse|@deepseek-ai\/dsh-host-directory-picker-browse|@deepseek-ai\/dsh-client-ui-directory-picker-browse/)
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
    assert.match(res.say, /Click the phone icon/)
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

test('下载二维码随插件分发，从 Web 改名返回只刷新当前设备配置', async () => {
  const agent = new StubAgent()
  const device_id = randomUUID()
  agent.st.device.device_id = device_id
  const server = await serve(createManagementHandler({ agent, connection: authed }))
  try {
    const status = () => server.call('GET', '/uumit-remote/api/status', { headers: cookie })
    assert.equal((await status()).json.data.rename_ideas, undefined)
    agent.st.service.full_access = true
    assert.equal((await status()).json.data.rename_ideas.length, 4)
    assert.equal(agent.status().rename_ideas, undefined)
    const image = await server.call('GET', '/uumit-remote/app-download.svg', { headers: cookie })
    assert.equal(image.status, 200)
    assert.equal(image.headers['content-type'], 'image/svg+xml')
    const downloadUrl = 'https://m.uumit.com/harness-mobile/download'
    const qr = qrSvgDataUrl(downloadUrl, { dark: '#0D1B35' })
    assert.equal(image.text.trim(), decodeURIComponent(qr.split(',')[1]).trim())
    const client = await server.call('GET', '/uumit-remote/client.js', { headers: cookie })
    assert.ok(client.text.includes(downloadUrl))
    const refresh = (id, headers = write) => server.call('POST', '/uumit-remote/api/refresh-address', {
      headers, body: JSON.stringify({ device_id: id }),
    })
    assert.equal((await refresh(device_id, cookie)).status, 403)
    assert.equal((await refresh(randomUUID())).status, 409)
    assert.deepEqual(agent.calls, [])
    assert.equal((await refresh(device_id)).status, 200)
    assert.deepEqual(agent.calls, [['refresh']])
  } finally {
    server.close()
  }
})
