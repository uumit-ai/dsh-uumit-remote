import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { randomUUID } from 'node:crypto'
import { reportJourney } from '../src/control/journey.js'

const here = dirname(fileURLToPath(import.meta.url))
// vm 上下文里创建的对象原型不同，按值比较
const plain = (v) => JSON.parse(JSON.stringify(v))
const source = readFileSync(join(here, '..', 'client.js'), 'utf8')
const pkg = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'))

test('侧栏打开只产生一组点击、曝光和反馈，部分重试保持匿名归属和原事件号', async () => {
  const sessionId = randomUUID()
  const batches = []
  const agent = {
    status: () => ({ device: { device_id: 'paired' } }),
    events: { sessionId, anonymousId: randomUUID() },
    api: {
      reportPluginEvents: async (events) => {
        batches.push(plain(events))
        return batches.length === 1
          ? { accepted: events.length - 1, rejected: [{ index: 2, reason: 'journey_unavailable' }] }
          : { accepted: events.length }
      },
    },
  }
  const pending = []
  const start = source.indexOf('function panelJourney(')
  const end = source.indexOf('function shareInviteText(', start)
  const panel = vm.runInNewContext(source.slice(start, end) + 'panelJourney', {
    crypto: { randomUUID },
    setTimeout: () => 1, clearTimeout: () => {},
    api(method, path, body) {
      assert.equal(method, 'POST')
      assert.equal(path, '/client-events')
      assert.equal(body.device_id, '')
      const call = reportJourney(agent, body).then((data) => ({ ok: true, data }))
      pending.push(call)
      return call
    },
  })('panel_sidebar', () => 'panel')
  const usage = { session_id: sessionId }
  panel.attach({ usage })
  panel.show('unpaired')
  panel.show('unpaired')
  panel.flush()
  await pending[0]
  panel.attach({ usage, device: { device_id: 'paired' } })
  panel.flush()
  await pending[1]
  panel.flush()
  assert.equal(batches.length, 2)
  const [first, retried] = batches
  assert.deepEqual(first.map((e) => e.properties.stage), ['click', 'visible', 'dialog'])
  assert.equal(new Set(first.map((e) => e.properties.action_id)).size, 1)
  assert.equal(new Set(first.map((e) => e.properties.trace_id)).size, 1)
  assert.deepEqual(retried, [first[2]])
})

test('刷新配对码遇忙和对话框确认各自反馈，不顶替原操作或伪造成功', async () => {
  const start = source.indexOf('function panelJourney(')
  const end = source.indexOf('function shareInviteText(', start)
  const rows = []
  const panel = vm.runInNewContext(source.slice(start, end) + 'panelJourney', {
    crypto: { randomUUID }, setTimeout: () => 1, clearTimeout: () => {},
    api: async (_method, _path, body) => {
      rows.push(...plain(body.events).map(e => e.properties))
      return { ok: true, data: { accepted: body.events.length } }
    },
  })(null, () => 'panel')
  panel.attach({ usage: { session_id: randomUUID() } })
  panel.show('pairing')
  let click
  panel.bind({
    addEventListener: (name, fn) => { if (name === 'click') click = fn },
    contains: () => true,
  })
  function tap(action) {
    const target = { getAttribute: name => name === 'data-j-id' ? action : null, closest: () => target }
    click({ target })
    return panel.operation(action)
  }
  const startOp = tap('pair_refresh')
  panel.pairingStarted(startOp)
  const duplicate = tap('pair_refresh')
  panel.busy()
  panel.observe({ state: 'paired' })
  const change = tap('exposure_public')
  const choice = tap('confirm')
  panel.confirmed(change, true)
  panel.response(panel.operation('exposure_public'), { ok: false, error: { error_code: 'VERIFICATION_REQUIRED' } })
  const cancelChange = tap('unpair')
  const cancel = tap('cancel')
  panel.confirmed(cancelChange, false)
  panel.flush()
  const received = op => rows.filter(r => r.action_id === op.id).map(r => [r.stage, r.result, r.reason])
  assert.deepEqual(received(startOp).slice(1), [['device', 'success', 'none']])
  assert.deepEqual(received(duplicate).slice(1), [['response', 'unavailable', 'conflict']])
  assert.deepEqual(received(choice).slice(1), [['dialog', 'closed', 'none']])
  assert.deepEqual(received(change).slice(1), [['confirmation', 'success', 'none'], ['response', 'failed', 'verification']])
  assert.deepEqual(received(cancel).slice(1), [['dialog', 'closed', 'none']])
  assert.deepEqual(received(cancelChange).slice(1), [['confirmation', 'cancelled', 'none']])
})

// 按 DSH 浏览器端加载器的方式执行：脚本只登记工厂，工厂拿到 require 后返回 cordis 插件导出
function load(hostname, requireFn = () => ({}), protocol = 'http:', storage, bootVersion, windowExtras) {
  let registered = null
  const window = {
    location: { hostname, protocol },
    __ModuleLoader__: { load: (entry) => { registered = entry } },
  }
  if (storage) window.localStorage = storage
  if (bootVersion) window.__DSH_BOOT__ = { release: { version: bootVersion }, rev: 'test', entries: [], batches: [] }
  if (windowExtras) Object.assign(window, windowExtras)
  vm.runInNewContext(source, { window })
  const requested = []
  const exports = registered.factory((name) => {
    requested.push(name)
    return requireFn(name)
  })
  return { registered, exports, window, requested }
}

test('client.js 是 DSH 加载器认的工厂格式，id 与包名一致，顶层不取任何模块', () => {
  const { registered, exports, requested } = load('127.0.0.1')
  assert.equal(registered.id, pkg.name)
  assert.equal(typeof registered.factory, 'function')
  assert.deepEqual(plain(exports.inject), ['slots', 'locale'])
  assert.equal(typeof exports.apply, 'function')
  assert.equal(typeof exports.mountManager, 'function')
  assert.deepEqual(requested, [], 'standalone page shim relies on no top-level require')
})

test('package.json 声明浏览器端：dsh.client 与 ./client 导出', () => {
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-sidebar'))
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-locale'))
  assert.ok(pkg.files.includes('client.js'))
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
  assert.ok(pkg.files.includes('locale/*.json'))
  const zhMeta = JSON.parse(readFileSync(join(here, '..', 'locale', 'zh.json'), 'utf8'))
  const enMeta = JSON.parse(readFileSync(join(here, '..', 'locale', 'en.json'), 'utf8'))
  assert.equal(zhMeta.meta.title, 'UUMit 远程访问')
  assert.equal(enMeta.meta.title, 'UUMit Remote Access')
  assert.equal(zhMeta.meta.detail, 'README.md')
  assert.equal(enMeta.meta.detail, 'README.en.md')
})

test('只在本机页面注册侧栏入口：回环地址与桌面客户端 dsh-app://app；远程页面不注册', () => {
  const { exports } = load('127.0.0.1')
  assert.ok(exports.isLocalPage({ hostname: '127.0.0.1', protocol: 'http:' }))
  assert.ok(exports.isLocalPage({ hostname: 'localhost', protocol: 'http:' }))
  assert.ok(exports.isLocalPage({ hostname: '[::1]', protocol: 'http:' }))
  // DSH 桌面客户端主窗口：dsh-app://app，请求由主进程代转到本机 Host
  assert.ok(exports.isLocalPage({ hostname: 'app', protocol: 'dsh-app:' }))
  // 同名的浏览器页面不是本机页面
  assert.ok(!exports.isLocalPage({ hostname: 'app', protocol: 'https:' }))
  assert.ok(!exports.isLocalPage({ hostname: 'app', protocol: 'http:' }))
  assert.ok(!exports.isLocalPage({ hostname: 'dsh--my-mac.uumit.cn', protocol: 'https:' }))
  assert.ok(!exports.isLocalPage(null))

  const remote = load('dsh--my-mac.uumit.cn', () => ({}), 'https:')
  let injected = 0
  remote.exports.apply({ slots: { inject: () => injected++, register: () => () => {} } })
  assert.equal(injected, 0)
})

test('桌面客户端页面同样注册入口', () => {
  const calls = []
  const desktop = load('app', () => ({}), 'dsh-app:')
  desktop.exports.apply({
    slots: {
      inject: (name, fn) => {
        calls.push(['inject', name])
        fn()
      },
      register: (spec) => {
        calls.push(['register', spec])
        return () => {}
      },
    },
  })
  assert.deepEqual(plain(calls[0]), ['inject', 'sidebar.footer.action'])
  assert.deepEqual(plain(calls[1]), ['register', { name: 'sidebar.footer.action', id: 'uumit-remote' }])
})

test('本机页面把入口注册到 sidebar.footer.action', () => {
  const calls = []
  const fakeReact = { createElement: () => null, useState: (v) => [v, () => {}], useRef: () => ({}), useEffect: () => {}, useCallback: (f) => f, Fragment: 'f' }
  const local = load('127.0.0.1', (name) => (name === 'react' ? fakeReact : { createPortal: () => null }))
  // vm 上下文里没有 document，ensureStyle 直接跳过
  local.exports.apply({
      slots: {
        inject: (name, fn) => {
          calls.push(['inject', name])
          fn()
        },
        register: (spec, comp) => {
          calls.push(['register', spec, typeof comp])
          return () => {}
        },
      },
  })
  assert.deepEqual(plain(calls[0]), ['inject', 'sidebar.footer.action'])
  assert.deepEqual(plain(calls[1]), ['register', { name: 'sidebar.footer.action', id: 'uumit-remote' }, 'function'])
  assert.deepEqual(local.requested, ['react', 'react-dom'])
})

test('展开态入口落位：借 settings.launcher 出口插进设置行，认不出时回退官方 slot 行', () => {
  const { exports } = load('127.0.0.1')
  const mark = exports.FOOTER_HOST_MARK

  function makeRow(options = {}) {
    const { mobileGroup = false } = options
    const row = {
      children: [],
      insertBefore(node, next) {
        const i = next ? row.children.indexOf(next) : -1
        if (i >= 0) row.children.splice(i, 0, node)
        else row.children.push(node)
        node.parentElement = row
        return node
      },
      querySelector(selector) {
        if (mobileGroup && selector === '[data-dshm-footer-group]') return row.children.find((n) => n.mobileGroup) || null
        return null
      },
    }
    const seat = {}
    const outlet = {
      parentElement: row,
      nextSibling: null,
      closest(selector) {
        if (selector === exports.FOOTER_SEAT_SELECTOR) return options.outsideSeat ? null : seat
        return null
      },
    }
    row.children.push(outlet)
    if (mobileGroup) {
      const group = { mobileGroup: true, parentElement: row, nextSibling: null }
      row.children.push(group)
    }
    const doc = {
      querySelector(selector) {
        if (selector === exports.FOOTER_ANCHOR_SELECTOR) return options.missingAnchor ? null : outlet
        return null
      },
      querySelectorAll(selector) {
        if (selector === '[' + mark + ']') return options.stale || []
        return []
      },
    }
    return { row, outlet, doc }
  }

  function hostNode() {
    return {
      parentElement: null,
      className: '',
      attrs: {},
      setAttribute(k, v) { this.attrs[k] = v },
      remove() { this.removed = true; if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((n) => n !== this) },
    }
  }

  // 正常：插在 settings.launcher 出口之后
  const a = makeRow()
  const hostA = hostNode()
  assert.equal(exports.ensureFooterHost(a.doc, hostA), true)
  assert.equal(a.row.children[0], a.outlet)
  assert.equal(a.row.children[1], hostA)
  // 已在同一行时不重复搬动
  assert.equal(exports.ensureFooterHost(a.doc, hostA), true)
  assert.equal(a.row.children.length, 2)
  // 有 dsh-mobile-plugin 的分组盒子时排到分组后面，不拆散它的手机+电脑
  const b = makeRow({ mobileGroup: true })
  const hostB = hostNode()
  assert.equal(exports.ensureFooterHost(b.doc, hostB), true)
  assert.equal(b.row.children[0], b.outlet)
  assert.equal(b.row.children[1].mobileGroup, true)
  assert.equal(b.row.children[2], hostB)
  // 认不出出口 / 出口不在侧栏底部座位时，不插并返回 false（调用方退回 sidebar.footer.action）
  assert.equal(exports.ensureFooterHost(makeRow({ missingAnchor: true }).doc, hostNode()), false)
  const outside = makeRow({ outsideSeat: true })
  assert.equal(exports.ensureFooterHost(outside.doc, hostNode()), false)
  assert.equal(outside.row.children.length, 1)
  // 清理同页残留的旧宿主节点，但保留当前节点
  const stale = hostNode()
  stale.parentElement = { children: [stale] }
  const keep = hostNode()
  const c = makeRow({ stale: [stale, keep] })
  exports.dropStaleFooterHosts(c.doc, keep)
  assert.equal(stale.removed, true)
  assert.ok(!keep.removed)
})

test('面板连接码取 user_code（与客户端、网页一致），只保留字母数字，没有时退回确认码', () => {
  const { exports } = load('127.0.0.1')
  assert.equal(exports.pairingCode({ user_code: 'k7qx-m2pa', confirm_code: 'AB12' }), 'K7QXM2PA')
  assert.equal(exports.pairingCode({ confirm_code: 'ab12' }), 'AB12')
  assert.equal(exports.pairingCode(null), '')
})

test('中英文字典完整且与缺失 key 回退一致；浏览器语言自动识别中文/英文', () => {
  const { exports } = load('127.0.0.1')
  const zhKeys = Object.keys(exports.I18N.zh).sort()
  const enKeys = Object.keys(exports.I18N.en).sort()
  assert.deepEqual(enKeys, zhKeys)
  for (const key of zhKeys) {
    assert.ok(exports.I18N.en[key], 'missing en translation for ' + key)
    assert.ok(!exports.I18N.zh[key].includes('\u200b') && !exports.I18N.en[key].includes('\u200b'))
  }
  assert.equal(exports.makeT('zh')('entry.label'), '远程访问')
  assert.equal(exports.makeT('en')('entry.label'), 'Remote access')
  assert.equal(exports.makeT('zh')('actions.modelsDesc'), '浏览平台当前上架的模型')
  assert.equal(exports.makeT('zh')('models.supplyCount', { count: 3 }), '3 个供给')
  assert.equal(exports.makeT('zh')('actions.inviteReward', { amount: '500' }), '注册奖励 500 UT')
  assert.equal(exports.makeT('zh')('pair.scanTitle'), '微信扫码连接')
  assert.equal(exports.makeT('en')('pair.scanTitle'), 'Scan with WeChat')
  assert.equal(exports.makeT('zh')('pair.expires'), '二维码有效期至')
  assert.equal(exports.makeT('en')('pair.expires'), 'QR code valid until')
  // 未提供的语言与缺失 key 回退到英文，再回退到 key 本身
  assert.equal(exports.makeT('ja')('entry.label'), 'Remote access')
  assert.equal(exports.makeT('en')('unknown.key'), 'unknown.key')
  assert.equal(exports.detectBrowserLocale({ languages: ['zh-CN', 'en-US'] }), 'zh')
  assert.equal(exports.detectBrowserLocale({ language: 'en-GB' }), 'en')
  assert.equal(exports.detectBrowserLocale({ languages: ['ja-JP'] }), 'en')
  assert.equal(exports.detectBrowserLocale({}), 'zh')
})

test('模型广场详情地址跟随平台网页域名，搜索可匹配名称、简介、厂商与模型标识', () => {
  const { exports } = load('127.0.0.1')
  assert.equal(
    exports.modelDetailUrl('https://m.uumit.com/', 'qwen3-8 flash'),
    'https://m.uumit.com/capabilities/models/product/qwen3-8%20flash',
  )
  assert.equal(
    exports.modelDetailUrl('', 'deepseek-v4'),
    'https://m.uumit.com/capabilities/models/product/deepseek-v4',
  )
  const models = [
    { slug: 'deepseek-v4', name: 'DeepSeek V4', summary: '通用推理', provider_name: 'DeepSeek', vendor_key: 'deepseek', vendor_name: 'DeepSeek' },
    { slug: 'qwen3-8', name: 'Qwen3.8', summary: '快速响应', provider_name: null, vendor_key: 'alibaba', vendor_name: 'Alibaba Qwen' },
  ]
  assert.deepEqual(
    exports.filterModelCatalog(models, 'deepseek 推理').map((model) => model.slug),
    ['deepseek-v4'],
  )
  assert.deepEqual(
    exports.filterModelCatalog(models, '').map((model) => model.slug),
    ['deepseek-v4', 'qwen3-8'],
  )
  assert.deepEqual(
    exports.filterModelCatalog(models, '', 'alibaba').map((model) => model.slug),
    ['qwen3-8'],
  )
  assert.equal(exports.modelVendorLabel(models[1], 'zh-CN'), '阿里通义')
  assert.equal(exports.modelVendorLabel(models[1], 'en-US'), 'Alibaba Qwen')
})

test('插件首页“配置模型”通过官方 settingsNavigation 服务直接打开模型广场', async () => {
  const fakeReact = { createElement: () => null, useState: (v) => [v, () => {}], useRef: () => ({}), useEffect: () => {}, useCallback: (f) => f, Fragment: 'f' }
  const local = load('127.0.0.1', (name) => (name === 'react' ? fakeReact : { createPortal: () => null }), 'http:', undefined, undefined, {
    fetch: async () => ({ json: async () => ({ ok: true, data: { dsh_model_market: true } }) }),
  })
  const opened = []
  const navigation = { open: (target) => { opened.push(plain(target)) } }
  const hostCtx = {
    get: (name) => name === 'settingsNavigation' ? navigation : null,
  }
  let panelClosed = 0
  assert.equal(
    local.exports.openModelMarketSettings(hostCtx, () => { panelClosed += 1 }),
    false,
    '模型页尚未注册时不应打开一个未知分区',
  )
  let disposeModelPage
  local.exports.apply({
    slots: {
      inject: (name, fn) => {
        const dispose = fn()
        if (name === 'settings.section') disposeModelPage = dispose
        return dispose
      },
      register: () => () => {},
    },
  })
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(
    local.exports.openModelMarketSettings(hostCtx, () => { panelClosed += 1 }),
    true,
  )
  assert.equal(panelClosed, 1, '先关闭插件面板，再打开设置')
  assert.deepEqual(opened, [{ section: 'uumit-model-market' }])
  assert.equal(
    local.exports.openModelMarketSettings({ get: () => null }, () => { panelClosed += 1 }),
    false,
    '旧宿主没有 settingsNavigation 时应保留网页兜底',
  )
  assert.equal(panelClosed, 1)
  disposeModelPage()
  assert.equal(local.exports.openModelMarketSettings(hostCtx), false)
})

test('DSH locale 接入：注册中英文字典、slot 声明 locale，并订阅语言切换', () => {
  const calls = []
  const registered = []
  const dicts = {}
  let localeListener = null
  let active = 'zh'
  const locale = {
    register: (ns, value) => {
      dicts[ns] = value
      calls.push(['locale.register', ns, Object.keys(value).sort()])
      return () => {}
    },
    bind: (ns) => (key, params) => {
      const dict = dicts[ns] && (dicts[ns][active] || dicts[ns].en)
      const value = !dict || dict[key] === undefined ? key : dict[key]
      return params ? value.replace(/\{(\w+)\}/g, (m, n) => (n in params ? String(params[n]) : m)) : value
    },
    getLocale: () => ({ active, locales: [{ id: 'zh' }, { id: 'en' }], revision: 1 }),
    subscribe: (fn) => {
      localeListener = fn
      return () => { localeListener = null }
    },
  }
  const fakeReact = { createElement: () => null, useState: (v) => [v, () => {}], useRef: () => ({}), useEffect: () => {}, useCallback: (f) => f, Fragment: 'f' }
  const local = load('127.0.0.1', (name) => (name === 'react' ? fakeReact : { createPortal: () => null }))
  local.exports.apply({
    locale,
    effect: (fn, label) => {
      calls.push(['effect', label])
      const disposer = fn()
      if (typeof disposer === 'function') registered.push(disposer)
      return () => disposer?.()
    },
    slots: {
      inject: (name, fn) => {
        calls.push(['inject', name])
        fn()
      },
      register: (spec) => {
        calls.push(['register', spec])
        return () => {}
      },
    },
  })
  assert.deepEqual(calls[0], ['effect', 'uumit-remote: locale dictionaries'])
  assert.deepEqual(calls[1], ['locale.register', 'uumitRemote', ['en', 'zh']])
  const entrySpec = calls.find((c) => c[0] === 'register' && c[1].name === 'sidebar.footer.action')[1]
  const guideSpec = calls.find((c) => c[0] === 'register' && c[1].name === 'plugins.bundle.activation')[1]
  assert.equal(entrySpec.locale, 'uumitRemote')
  assert.equal(guideSpec.locale, 'uumitRemote')
  assert.equal(calls.some((c) => c[0] === 'register' && c[1].name === 'settings.section'), false)
  assert.equal(registered.length, 2, 'locale 与模型广场在线开关各注册一个清理器')
  assert.deepEqual(local.requested, ['react', 'react-dom'])
  // 语言桥跟随 active 切换，并回退 en 再回退 key
  const bridge = local.exports.createDshI18n(locale)
  assert.equal(bridge.t('entry.label'), '远程访问')
  const off = bridge.subscribe(() => {})
  assert.equal(typeof localeListener, 'function')
  off()
  assert.equal(localeListener, null)
  active = 'en'
  assert.equal(bridge.t('entry.label'), 'Remote access')
  assert.equal(bridge.t('no.such.key'), 'no.such.key')
  active = 'ja'
  assert.equal(bridge.t('entry.label'), 'Remote access')
})

test('DSH 模型广场设置页按线上开关动态注册和撤销', async () => {
  let enabled = true
  let poll = null
  let modelSpec = null
  let modelDisposed = 0
  const calls = []
  const local = load('127.0.0.1', () => ({}), 'http:', undefined, undefined, {
    fetch: async () => ({
      json: async () => ({ ok: true, data: { dsh_model_market: enabled } }),
    }),
    setInterval: (fn) => {
      poll = fn
      return 1
    },
    clearInterval: () => {},
  })
  local.exports.apply({
    effect: (fn) => fn(),
    slots: {
      inject: (name, fn) => {
        calls.push(['inject', name])
        if (name !== 'settings.section') return fn()
        const dispose = fn()
        return () => {
          if (typeof dispose === 'function') dispose()
        }
      },
      register: (spec) => {
        calls.push(['register', spec])
        if (spec.name !== 'settings.section') return () => {}
        return () => {
          modelSpec = spec
          modelDisposed += 1
        }
      },
    },
  })
  assert.equal(calls.some((c) => c[0] === 'inject' && c[1] === 'settings.section'), false)
  await new Promise((resolve) => setTimeout(resolve, 0))
  modelSpec = calls.find((c) => c[0] === 'register' && c[1] && c[1].name === 'settings.section')?.[1]
  assert.equal(modelSpec.id, 'uumit-model-market')
  assert.equal(modelSpec.locale, 'uumitRemote')
  assert.equal(modelSpec.label(), '模型广场')
  assert.equal(typeof poll, 'function')

  enabled = false
  await poll()
  assert.equal(modelDisposed, 1)
  assert.equal(local.exports.openModelMarketSettings({ get: () => null }), false)
})


test('签到金额按实际绑定加成和连签奖励相加，旧接口缺失连签字段时也可显示', () => {
  const { exports } = load('127.0.0.1')
  const day = { base_reward_ut: 5, expected_binding_bonus_ut: 0 }
  assert.equal(exports.dailyReward(day), 5)
  assert.equal(exports.dailyReward({ ...day, expected_streak_bonus_ut: 10 }), 15)
  assert.equal(exports.dailyReward({ ...day, expected_binding_bonus_ut: 5, expected_streak_bonus_ut: 10 }), 20)
})

test('DSH 模型广场只认平台下发的 dsh_model_market 布尔开关', () => {
  const { exports } = load('127.0.0.1')
  assert.equal(exports.dshModelMarketEnabled(null), false)
  assert.equal(exports.dshModelMarketEnabled({ client_features: {} }), false)
  assert.equal(exports.dshModelMarketEnabled({ client_features: { dsh_model_market: false } }), false)
  assert.equal(exports.dshModelMarketEnabled({ client_features: { dsh_model_market: true } }), true)
})

test('客户端更新/兼容诊断辅助：指纹、诊断文本、按宿主给出更新命令', () => {
  const { exports } = load('127.0.0.1')
  const st = {
    plugin_version: '0.1.0-beta.7',
    host_kind: 'desktop',
    dsh_version: '0.3.0-rc.2',
    compat: { level: 'ok', missing: [] },
    update: { state: 'update_available', target_version: '0.1.0-beta.8' },
  }
  assert.equal(exports.updateFingerprint(st), 'desktop|0.3.0-rc.2|0.1.0-beta.7|update_available|0.1.0-beta.8')
  const diag = exports.diagnosticsText(st)
  assert.match(diag, /host=desktop/)
  assert.match(diag, /dsh=0\.3\.0-rc\.2/)
  assert.match(diag, /plugin=0\.1\.0-beta\.7/)
  assert.equal(exports.updateInstruction(st), '', '桌面端默认不输出 CLI 命令')
  assert.equal(
    exports.updateInstruction({ host_kind: 'web', update: { target_version: '0.1.0-beta.8' } }),
    'dsh plugin --profile web add dsh-uumit-remote@0.1.0-beta.8'
  )
  assert.equal(exports.updateInstruction({ host_kind: 'web', update: { command: 'custom-cmd' } }), 'custom-cmd')
  assert.equal(
    exports.updateInstruction({ host_kind: 'web', update: { command: 'dsh plugin --profile web add @uumit-ai/dsh-uumit-remote@0.1.0-beta.8' } }),
    'dsh plugin --profile web add dsh-uumit-remote@0.1.0-beta.8'
  )
})


test('DSH 0.3 目录流桥接：注册 directory.browser 工厂与三个工作区目录流槽位，远程页面也生效', () => {
  const fakeReact = { createElement: () => null, useState: (v) => [v, () => {}], useRef: () => ({}), useEffect: () => {}, useCallback: (f) => f, Fragment: 'f' }
  for (const [host, protocol] of [['127.0.0.1', 'http:'], ['dsh--my-mac.uumit.cn', 'https:']]) {
    const calls = []
    const local = load(host, (name) => (name === 'react' ? fakeReact : { createPortal: () => null }), protocol, undefined, '0.3.0-rc.5')
    assert.equal(local.exports.dshSupportsDirectoryFlowFactories(), true)
    local.exports.apply({
      slots: {
        inject: (name, fn) => {
          calls.push(['inject', name])
          fn()
        },
        registerFactory: (spec, comp) => {
          calls.push(['registerFactory', spec, comp])
          return () => {}
        },
        register: (spec, comp) => {
          calls.push(['register', spec, comp])
          return () => {}
        },
      },
    })
    const factoryCall = calls.find((c) => c[0] === 'registerFactory' && c[1].name === 'directory.browser')
    assert.ok(factoryCall, '需要注册 directory.browser 工厂')
    assert.equal(factoryCall[1].scope, 'root')
    const rendered = factoryCall[2]({
      open: true,
      busy: false,
      onPicked() {},
      onCancel() {},
      onError() {},
      surface: 'directory.browser.web',
      renderFactorySlot: (name, props, opts) => ({ name, props, opts }),
    })
    assert.equal(rendered.name, 'directory.browser.web')
    assert.deepEqual(plain(rendered.opts), { fallback: null })
    assert.equal(rendered.props.open, true)
    for (const slot of local.exports.DIRECTORY_FLOW_SLOTS) {
      const reg = calls.find((c) => c[0] === 'register' && c[1].name === slot)
      assert.ok(reg, '需要占用目录流槽位 ' + slot)
      const out = reg[2]({
        open: true,
        busy: true,
        onPicked() {},
        onCancel() {},
        onError() {},
        renderFactorySlot: (name, props, opts) => ({ name, props, opts }),
      })
      assert.equal(out.name, 'directory.browser')
      assert.equal(out.props.busy, true)
      assert.deepEqual(plain(out.opts), { fallback: null })
    }
    if (host !== '127.0.0.1') {
      assert.ok(!calls.some((c) => c[0] === 'register' && c[1].name === 'sidebar.footer.action'), '远程页面不显示侧栏入口')
    }
  }
  const old = load('127.0.0.1', undefined, 'http:', undefined, '0.2.2-rc.1')
  assert.equal(old.exports.dshSupportsDirectoryFlowFactories(), false)
  assert.equal(load('127.0.0.1').exports.dshSupportsDirectoryFlowFactories(), false)
})

test('DSH 0.4 目录流由宿主原生注册，插件不再重复桥接', () => {
  const local = load('127.0.0.1', () => ({}), 'http:', undefined, '0.4.0-rc.1')
  assert.equal(local.exports.dshSupportsDirectoryFlowFactories(), false)
  const future = load('127.0.0.1', () => ({}), 'http:', undefined, '1.0.0')
  assert.equal(future.exports.dshSupportsDirectoryFlowFactories(), false)
})

test('DSH 0.3 插件禁用时恢复目录选择器广播，让宿主 auto 浏览器端重新占用目录流槽位', () => {
  const fakeReact = { createElement: () => null, useState: (v) => [v, () => {}], useRef: () => ({}), useEffect: () => {}, useCallback: (f) => f, Fragment: 'f' }
  const local = load(
    '127.0.0.1',
    (name) => (name === 'react' ? fakeReact : { createPortal: () => null }),
    'http:',
    undefined,
    '0.3.0-rc.5',
    { __UUMIT_DIRECTORY_PICKER_RESTORE__: { kind: 'native' } },
  )
  const disposers = []
  local.exports.apply({
    effect: (fn) => {
      const d = fn()
      const dispose = typeof d === 'function' ? d : () => {}
      disposers.push(dispose)
      return () => dispose()
    },
    slots: {
      inject: (name, fn) => fn(),
      registerFactory: () => () => {},
      register: () => () => {},
    },
  })
  assert.equal(local.window.__DSH_DIRECTORY_PICKER_BACKEND__, undefined)
  assert.ok(disposers.length >= 1)
  for (const dispose of disposers) dispose()
  assert.deepEqual(plain(local.window.__DSH_DIRECTORY_PICKER_BACKEND__), { kind: 'native' })
})

test('自动更新检查：取版本列表里最新的可安装稳定版本，跳过预发布/被弃用/不兼容', () => {
  const { exports } = load('127.0.0.1')
  assert.equal(exports.pluginUpdateFromVersionList(null), null)
  assert.equal(exports.pluginUpdateFromVersionList({ status: 'refused' }), null)
  const list = {
    status: 'listed',
    installed: '0.1.0',
    versions: [
      { version: '0.3.0-beta.1', bundle: true, prerelease: true, tags: ['beta'] },
      { version: '0.2.1', bundle: true, prerelease: false, deprecated: 'broken', tags: [] },
      { version: '0.2.0', bundle: true, prerelease: false, incompatible: { reason: 'dsh-version' }, tags: [] },
      { version: '0.7.0', bundle: false, prerelease: false, tags: [] },
      { version: '0.2.0', bundle: true, prerelease: false, publishedAt: '2026-12-20T00:00:00Z', tags: ['latest'] },
      { version: '0.1.9', bundle: true, prerelease: false, tags: [] },
    ],
  }
  const update = exports.pluginUpdateFromVersionList(list)
  assert.equal(update.state, 'update_available')
  assert.equal(update.target_version, '0.2.0')
  assert.equal(update.current, '0.1.0')
  assert.equal(update.published_at, '2026-12-20T00:00:00Z')
})

test('自动更新检查：DSH 插件管理器服务晚到时通知入口重新检查并立即出更新', async () => {
  const { exports } = load('127.0.0.1')
  const probe = exports.createUpdateProbe()
  let notified = 0
  const off = probe.subscribe(() => { notified += 1 })
  // 服务还没注入时先查一次：不缓存失败结果
  assert.equal(await probe.check(), null)
  let fetches = 0
  probe.setFetcher(async () => {
    fetches += 1
    return {
      ok: true,
      value: {
        status: 'listed',
        installed: '0.0.9',
        versions: [{ version: '0.1.0', bundle: true, prerelease: false, tags: ['latest'] }],
      },
    }
  })
  assert.equal(notified, 1, '注入插件管理器服务后通知入口刷新')
  const update = await probe.check()
  assert.equal(update.state, 'update_available')
  assert.equal(update.target_version, '0.1.0')
  // 命中缓存，不重复请求
  await probe.check()
  assert.equal(fetches, 1)
  off()
})

test('插件内一键更新：调用插件管理器 updateBundle，透传 requestId，并转发进度事件', async () => {
  const { exports } = load('127.0.0.1')
  const probe = exports.createUpdateProbe()
  assert.equal(probe.canUpdate(), false)
  await assert.rejects(() => probe.applyUpdate('0.3.0', 'req-1'), /update_unavailable/)
  const calls = []
  probe.setUpdateRunner(async (version, options) => {
    calls.push([version, options])
    return { ok: true, value: { from: '0.2.0', to: version, step: 'install', result: { changed: true, application: 'applied', stage: 'install', target: 'dsh-uumit-remote' } } }
  })
  assert.equal(probe.canUpdate(), true)
  const steps = []
  const offProgress = probe.subscribeUpdateProgress((p) => steps.push(p.step))
  probe.notifyUpdateProgress({ requestId: 'req-1', step: 'checking' })
  probe.notifyUpdateProgress({ requestId: 'req-1', step: 'installing' })
  assert.deepEqual(steps, ['checking', 'installing'])
  offProgress()
  probe.notifyUpdateProgress({ requestId: 'req-1', step: 'removing' })
  assert.deepEqual(steps, ['checking', 'installing'])
  const answer = await probe.applyUpdate('0.3.0', 'req-1')
  assert.deepEqual(plain(calls), [['0.3.0', { requestId: 'req-1' }]])
  assert.deepEqual(plain(exports.normalizeUpdateOutcome(answer, '0.3.0')), { kind: 'applied', version: '0.3.0' })
  // 清缓存后再查会重新请求版本清单
  let fetches = 0
  probe.setFetcher(async () => {
    fetches += 1
    return { ok: true, value: { status: 'listed', installed: '0.2.0', versions: [{ version: '0.3.0', bundle: true, prerelease: false, tags: ['latest'] }] } }
  })
  assert.ok(await probe.check())
  await probe.check()
  assert.equal(fetches, 1)
  probe.invalidate()
  await probe.check()
  assert.equal(fetches, 2)
})

test('一键更新结果归一化：applied / restart / 失败各形态', () => {
  const { normalizeUpdateOutcome } = load('127.0.0.1').exports
  assert.deepEqual(plain(normalizeUpdateOutcome({
    ok: true, value: { from: '0.2.0', to: '0.3.0', step: 'install', result: { application: 'applied' } },
  }, '0.3.0')), { kind: 'applied', version: '0.3.0' })
  assert.deepEqual(plain(normalizeUpdateOutcome({
    ok: true, value: { from: '0.2.0', to: '0.3.0', step: 'install', result: { application: 'restart-required', restartReason: 'no-hmr' } },
  }, '0.3.0')), { kind: 'restart', version: '0.3.0', restartReason: 'no-hmr' })
  assert.deepEqual(plain(normalizeUpdateOutcome({
    ok: true, value: { from: '0.2.0', to: '0.3.0', step: 'check', result: { application: 'failed', error: { code: 'invalid-spec', diagnostic: 'dsh-uumit-remote is installed from a local path' } } },
  }, '0.3.0')), { kind: 'error', version: '0.2.0', target: '0.3.0', reason: 'dsh-uumit-remote is installed from a local path', pendingBuilds: [] })
  assert.deepEqual(plain(normalizeUpdateOutcome({
    ok: true, value: {
      from: '0.2.0', to: '0.3.0', step: 'install',
      result: { application: 'failed', error: { code: 'operation-error', diagnostic: 'ERR_PNPM_FETCH_404' }, pendingBuilds: [] },
      restore: { application: 'applied', version: '0.2.0' },
    },
  }, '0.3.0')), { kind: 'restored', version: '0.2.0', target: '0.3.0', reason: 'ERR_PNPM_FETCH_404' })
  assert.deepEqual(plain(normalizeUpdateOutcome({
    ok: true, value: {
      from: '0.2.0', to: '0.3.0', step: 'install',
      result: { application: 'failed', error: { code: 'operation-error', diagnostic: 'boom' } },
      restore: { application: 'failed' },
    },
  }, '0.3.0')), { kind: 'broken', version: '0.2.0', target: '0.3.0', reason: 'boom' })
  assert.deepEqual(plain(normalizeUpdateOutcome({
    ok: true, value: { from: '0.2.0', to: '0.3.0', step: 'install', result: { application: 'cancelled' } },
  }, '0.3.0')), { kind: 'cancelled', version: '0.2.0' })
  assert.deepEqual(plain(normalizeUpdateOutcome({ ok: false, error: { message: 'gateway unavailable' } }, '0.3.0')), {
    kind: 'error', version: '0.3.0', reason: 'gateway unavailable',
  })
  assert.deepEqual(plain(normalizeUpdateOutcome(null, '0.3.0')), { kind: 'error', version: '0.3.0', reason: '' })
})

test('更新来源合并：平台更新优先，平台没配置时用本地版本检查兜底', () => {
  const { exports } = load('127.0.0.1')
  const local = { state: 'update_available', target_version: '0.2.0' }
  const base = { state: 'paired', plugin_version: '0.1.0', update: null }
  const merged = exports.mergeStatusUpdate(base, local)
  assert.equal(merged.update, local)
  assert.equal(base.update, null, '不原地修改平台状态对象')
  const platformAvailable = { ...base, update: { state: 'update_available', target_version: '0.1.1', message: '平台提示' } }
  assert.equal(exports.mergeStatusUpdate(platformAvailable, local).update.target_version, '0.1.1')
  const platformRequired = { ...base, update: { state: 'update_required', target_version: '0.2.0' } }
  assert.equal(exports.mergeStatusUpdate(platformRequired, local).update.state, 'update_required')
})

test('入口展示：有可用更新时显示「可更新」标签；暂不提醒后不再显示；在线是绿点', () => {
  const first = load('127.0.0.1').exports
  const status = { state: 'paired', plugin_version: '0.1.0', host_kind: 'desktop', dsh_version: '0.3.0-rc.4', tunnel: { state: 'online' }, service: { tier: 'private' }, compat: { level: 'ok' } }
  const local = { state: 'update_available', target_version: '0.2.0' }
  assert.deepEqual(plain(first.entryPresentation(status, local)), { tone: 'update', title: 'UUMit 远程访问（有可用更新）' })
  assert.equal(first.badgeLabel('update'), '可更新')
  assert.equal(first.badgeLabel('bad'), '需更新')
  assert.equal(first.badgeLabel('ok'), '')
  assert.deepEqual(plain(first.entryPresentation(status, null)), { tone: 'ok', title: 'UUMit 远程访问（在线）' })
  const fp = first.updateFingerprint(first.mergeStatusUpdate(status, local))
  first.writeDismiss(fp)
  assert.deepEqual(plain(first.entryPresentation(status, local)), { tone: '', title: 'UUMit 远程访问' })
  const required = first.entryPresentation({ ...status, update: { state: 'update_required', target_version: '0.2.0' } }, null)
  assert.deepEqual(plain(required), { tone: 'bad', title: 'UUMit 远程访问（需要更新）' })
  // 英文环境：标题和角标都跟随传入的 t（新实例避免沿用上一段的暂不提醒状态）
  const second = load('127.0.0.1').exports
  const en = second.makeT('en')
  assert.deepEqual(plain(second.entryPresentation(status, local, en)), { tone: 'update', title: 'UUMit Remote Access (Update available)' })
  assert.equal(second.badgeLabel('update', en), 'Update')
  assert.equal(second.badgeLabel('bad', en), 'Update')
  assert.deepEqual(plain(second.entryPresentation(status, null, en)), { tone: 'ok', title: 'UUMit Remote Access (Online)' })
  second.writeDismiss(second.updateFingerprint(second.mergeStatusUpdate(status, local)))
  assert.deepEqual(plain(second.entryPresentation(status, local, en)), { tone: '', title: 'UUMit Remote Access' })
})

test('注册邀请分享：只读取注册奖励金额，并原样带入后端规则', () => {
  const { exports } = load('127.0.0.1')
  assert.equal(exports.shareInviteText(null), '')
  assert.equal(exports.shareInviteText({ invite_url: '' }), '')
  const url = 'https://m.uumit.com/join?code=ABC123&invite_code=ABC123'
  const plainText = exports.shareInviteText({ invite_url: url, reward: { enabled: false } })
  assert.match(plainText, /邀请你加入 UUMit/)
  assert.match(plainText, /DeepSeek Harness 远程访问插件/)
  assert.ok(plainText.endsWith('：' + url))
  assert.ok(!plainText.includes('UT'))

  const registrationReward = {
    enabled: true,
    amount_ut: '500.00',
    conditions: ['registration', 'first_order', 'agent_bound'],
    rule_text: {
      zh: '好友通过邀请链接注册并完成首单、绑定 Agent 后，双方各得注册奖励。',
      en: 'The friend signs up, completes a first order and binds an agent; both sides earn the reward.',
    },
  }
  const rewardText = exports.shareInviteText({
    invite_url: url,
    reward: { enabled: true, invitee_amount_ut: '200.00' },
    registration_reward: registrationReward,
  })
  assert.match(rewardText, /注册奖励为 500 UT/)
  assert.ok(rewardText.includes(registrationReward.rule_text.zh))
  assert.ok(!rewardText.includes('200'))
  assert.ok(!rewardText.includes('好友达标'))
  assert.ok(rewardText.endsWith(url))

  const en = exports.makeT('en')
  const enPlain = exports.shareInviteText({ invite_url: url, registration_reward: { enabled: false } }, en)
  assert.match(enPlain, /Join me on UUMit/)
  assert.ok(enPlain.endsWith(': ' + url))
  const enReward = exports.shareInviteText({ invite_url: url, registration_reward: registrationReward }, en)
  assert.match(enReward, /registration reward is 500 UT/i)
  assert.ok(enReward.includes(registrationReward.rule_text.en))
})

test('注册奖励展示仅信 registration_reward，旧连接奖励不会冒充注册奖励', () => {
  const { exports } = load('127.0.0.1')
  const legacyOnly = exports.inviteRegistrationReward({
    reward: { enabled: true, inviter_amount_ut: '999.00', invitee_amount_ut: '999.00' },
  }, 'zh')
  assert.deepEqual(plain(legacyOnly), { enabled: false, amountRaw: '', amountText: '', cny: '', ruleText: '', conditions: [] })

  const view = exports.inviteRegistrationReward({
    reward: { enabled: true, inviter_amount_ut: '999.00' },
    registration_reward: {
      enabled: true,
      amount_ut: '500.00',
      conditions: ['agent_bound', 'registration'],
      rule_text: { zh: '后端原文', en: 'Backend wording' },
    },
  }, 'en')
  assert.deepEqual(plain(view), {
    enabled: true,
    amountRaw: '500.00',
    amountText: '500',
    cny: '',
    ruleText: 'Backend wording',
    conditions: ['agent_bound', 'registration'],
  })
})

test('人民币参考价值使用平台每元 UT 数，兼容小额和旧平台，非法值不展示', () => {
  const { rewardCny } = load('127.0.0.1').exports
  assert.equal(rewardCny('125.00', 250, 'zh'), '≈¥0.50')
  assert.equal(rewardCny('125.00', 50, 'en'), '≈CN¥2.50')
  assert.equal(rewardCny('1', 3, 'zh'), '≈¥0.33')
  assert.equal(rewardCny(1, 500, 'zh'), '<¥0.01')
  for (const invalid of [null, undefined, 0, -1, NaN, Infinity, true, {}, [100], 'n/a']) {
    assert.equal(rewardCny(100, invalid, 'zh'), '')
    assert.equal(rewardCny(invalid, 250, 'zh'), '')
  }
})

test('分享与规则按同一比例折算，保留实际 UT、领取条件和完整链接', () => {
  const { shareInviteText, makeT, inviteRegistrationReward, inviteRuleTextWithAmount } = load('127.0.0.1').exports
  const url = 'https://m.uumit.com/join?code=UU-1&ch=dsh&sid=sh_1&intent=register'
  const invite = { invite_url: url, registration_reward: { enabled: true, amount_ut: '125.00' } }
  const zh = makeT('zh')
  const reward = inviteRegistrationReward(invite, 'zh', 250)
  assert.equal(reward.cny, '≈¥0.50')
  const text = shareInviteText(invite, zh, 250)
  assert.match(text, /首次绑定 DSH 插件.*各得 125 UT（≈¥0.50）.*不可提现/)
  assert.ok(text.endsWith(url))
  assert.match(shareInviteText(invite, makeT('en'), 250), /each earn 125 UT \(≈CN¥0.50\)/)
  assert.equal(inviteRuleTextWithAmount('双方各得注册奖励。', reward.amountText, zh, reward.cny),
    '双方各得 125 UT（≈¥0.50） 注册奖励。')
  invite.invite_url = 'https://m.uumit.com/join?code=UU-1'
  assert.match(shareInviteText(invite, zh, 250), /注册奖励为 125 UT（≈¥0.50）/)
  assert.doesNotMatch(shareInviteText(invite, zh, 0), /¥|≈/)
  invite.registration_reward.enabled = false
  assert.doesNotMatch(shareInviteText(invite, zh, 250), /¥|UT/)
})

test('规则页把后端金额直接并入资格说明原句', () => {
  const { exports } = load('127.0.0.1')
  const zhRule = '好友通过邀请链接注册并完成首单、绑定 Agent 后，双方各得注册奖励。'
  const enRule = 'The friend signs up via your invite link, completes a first order and binds an agent; both sides earn the registration reward.'
  assert.equal(
    exports.inviteRuleTextWithAmount(zhRule, '100', exports.makeT('zh')),
    '好友通过邀请链接注册并完成首单、绑定 Agent 后，双方各得 100 UT 注册奖励。',
  )
  assert.equal(
    exports.inviteRuleTextWithAmount(enRule, '100', exports.makeT('en')),
    'The friend signs up via your invite link, completes a first order and binds an agent; both sides earn a 100 UT registration reward.',
  )
  assert.equal(
    exports.inviteRuleTextWithAmount('完成后可获得奖励。', '100', exports.makeT('zh')),
    '完成后可获得奖励。当前注册奖励为 100 UT。',
  )
})

test('邀请链接缓存：TTL 内复用，过期后失效，二维码不完整时不进入缓存条件', () => {
  const { exports } = load('127.0.0.1')
  const invite = { invite_url: 'https://m.uumit.com/join?code=CACHE', qr: { size: 1, rows: ['1'] } }
  const cache = { data: invite, savedAt: 1000 }
  const ttl = 5 * 60 * 1000
  assert.deepEqual(plain(exports.freshShareCache(cache, ttl, 1000 + ttl - 1)), plain(invite))
  assert.equal(exports.freshShareCache(cache, ttl, 1000 + ttl), null)
  assert.equal(exports.freshShareCache(cache, ttl, 999), null)
  assert.equal(exports.freshShareCache(null, ttl, 1000), null)
  assert.equal(exports.shareQrReady(invite), true)
  assert.equal(exports.shareQrReady({ qr: { size: 2, rows: ['1'] } }), false)
  assert.equal(exports.shareQrReady({ invite_url: invite.invite_url }), false)
})

test('首次安装引导：未连接且首次加载时自动弹；标记后刷新不重复；已连接或降级不弹', () => {
  const data = {}
  const storage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v) },
  }
  const first = load('127.0.0.1', () => ({}), 'http:', storage).exports
  assert.equal(first.hasSeenOnboarding(), false)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'unpaired', compat: { level: 'ok' } }), true)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'paired', compat: { level: 'ok' } }), false)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'pairing', compat: { level: 'ok' } }), false)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'unpaired', compat: { level: 'degraded' } }), false)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'unavailable' }), false)
  first.markOnboardingSeen()
  assert.equal(first.hasSeenOnboarding(), true)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'unpaired', compat: { level: 'ok' } }), false)
  // 模拟刷新/重启后的新模块实例：localStorage 里的标记继续生效
  const second = load('127.0.0.1', () => ({}), 'http:', storage).exports
  assert.equal(second.hasSeenOnboarding(), true)
  assert.equal(second.shouldAutoOpenOnboarding({ state: 'unpaired', compat: { level: 'ok' } }), false)
})

test('连接成功后首次使用引导只提示一次', () => {
  const data = {}
  const storage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v) },
  }
  const first = load('127.0.0.1', () => ({}), 'http:', storage).exports
  assert.equal(first.hasSeenConnectedGuide(), false)
  first.markConnectedGuideSeen()
  assert.equal(first.hasSeenConnectedGuide(), true)
  const second = load('127.0.0.1', () => ({}), 'http:', storage).exports
  assert.equal(second.hasSeenConnectedGuide(), true)
})

test('DSH 专属邀请仅展示注册、首次配对和后端奖励金额', () => {
  const { exports } = load('127.0.0.1')
  const view = exports.inviteRegistrationReward({
    invite_url: 'https://m.uumit.com/join?code=UU-1&ch=dsh&sid=sh_1',
    registration_reward: { enabled: true, amount_ut: '125.00', conditions: null },
  }, 'zh')
  assert.equal(view.amountText, '125')
  assert.deepEqual(plain(view.conditions), ['registration', 'dsh_paired'])
})

test('DSH 邀请文案保留完整专属链接，普通链接不承诺绑定插件领奖', () => {
  const { exports } = load('127.0.0.1')
  const reward = { enabled: true, amount_ut: '125.00', conditions: null, rule_text: { zh: 'DSH 规则' } }
  const url = 'https://m.uumit.com/join?code=UU-1&ch=dsh&sid=sh_1&intent=register'
  const data = { invite_url: url, registration_reward: reward }
  const text = exports.shareInviteText(data, exports.makeT('zh'))
  assert.match(text, /注册新账号.*同一账号.*首次绑定 DSH 插件.*各得 125 UT/)
  assert.ok(text.endsWith(url))
  assert.match(exports.shareInviteText(data, exports.makeT('en')), /pair the DSH plugin.*each earn 125 UT/)
  const plain = { ...data, invite_url: 'https://m.uumit.com/join?code=UU-1&ch=dsh' }
  assert.deepEqual(Array.from(exports.inviteRegistrationReward(plain, 'zh').conditions), [])
  reward.enabled = false
  assert.doesNotMatch(exports.shareInviteText(data, exports.makeT('zh')), /125 UT/)
})

test('邀请记录区分 DSH 统计和全渠道明细，仅折算该笔已发的注册奖励', () => {
  const { exports } = load('127.0.0.1')
  const view = {
    cashToUtRate: 250, rewardCny: exports.rewardCny, t: exports.makeT('zh'), icon: () => '',
    i18n: {}, i18nIntl: () => 'zh-CN', normalizeLocale: s => s,
    el: (_, attrs, ...children) => attrs?.text || children.join(' '),
  }
  const code = source.slice(source.indexOf('function positiveUt('), source.indexOf('function rewardCny('))
    + source.slice(source.indexOf('function formatInviteUtAmount('), source.indexOf('function inviteRegistrationReward('))
    + source.slice(source.indexOf('function inviteStatsView('), source.indexOf('function showInviteRecords('))
  vm.runInNewContext(code, view)
  const stats = { invited: 4, activated: 2, earned_ut: '750.00' }
  assert.equal(view.inviteStatsView({ stats, invite_url: 'https://example.test/?ch=connector&sid=x' }), null)
  const summary = view.inviteStatsView({ stats, invite_url: 'https://example.test/?ch=dsh&sid=x' })
  assert.match(summary, /DSH 邀请概览.*已注册 4.*已激活 2.*750 UT.*≈¥3\.00/)
  const row = { invitee_nickname: '李**', registered_at: '2026-12-31T00:00:00Z', registration_reward_ut: '125.00',
    reward_status: 'issued', reward_ut: '999.00' }
  const render = registration_reward_status => view.inviteRecordRow({ ...row, registration_reward_status })
  assert.match(render('issued'), /李\*\*.*\+125 UT.*已到账 · ≈¥0\.50/)
  for (const state of ['waiting', 'pending', undefined]) assert.doesNotMatch(render(state), /UT|¥|已到账/)
  assert.match(render('pending'), /发放中/)
  assert.match(render('waiting'), /暂未到账/)
  view.cashToUtRate = null
  view.t = exports.makeT('en')
  assert.match(render('issued'), /\+125 UT.*Credited/)
  assert.doesNotMatch(render('issued'), /999|¥/)
})

test('签到卡片只展示一笔实际金额，不按最新绑定状态补算', () => {
  const { exports } = load('127.0.0.1')
  const ordinary = { other_checkin_today_ut: '5.00', client_binding_eligible: true, base_reward_ut: 99 }
  assert.equal(exports.dailyCredited(ordinary), 5)
  assert.equal(exports.dailyCredited({ ...ordinary, credited_today_ut: '10.00' }), 10)
  assert.equal(exports.dailyCredited({}, '15'), 15)
  assert.equal(exports.dailyCredited({ base_reward_ut: 5 }), 0)
  assert.equal(exports.dailyCredited({ credited_today_ut: '0' }, '5'), 0)
})

test('只为本次签到的实发总额播放一次动画，重复、无效、失败和过期响应均不播放', async () => {
  const code = source.slice(source.indexOf('function positiveUt('), source.indexOf('function rewardCny('))
    + source.slice(source.indexOf('function claimDaily()'), source.indexOf("var wrap = el('div', { class: 'urm' })"))
  async function claim(response, change = {}) {
    const receipts = []
    let requests = 0
    const view = {
      wallet: { checked_in_today: false, base_reward_ut: 5 },
      walletPending: false, walletSeq: 0, walletOwner: 'device', disposed: false,
      state: {}, render() {}, syncWallet() {},
      journey: { operation: id => id, response() {} },
      showDailyCredit: amount => receipts.push(amount),
      api: async (method, path, body, op) => {
        requests++
        assert.deepEqual([method, path, body.device_id, op], ['POST', '/account/checkin', 'device', 'checkin_claim'])
        return response
      },
    }
    vm.runInNewContext(code, view)
    view.claimDaily()
    view.claimDaily()
    Object.assign(view, change)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(requests, 1)
    return receipts
  }
  const success = { ok: true, data: { already_done: false, credited_ut: '60.00', reward_ut: '5' } }
  assert.deepEqual(await claim(success), [60])
  assert.deepEqual(await claim(success, { walletSeq: 2 }), [])
  assert.deepEqual(await claim(success, { disposed: true }), [])
  assert.deepEqual(await claim({ ok: false, data: success.data }), [])
  assert.deepEqual(await claim({ ok: true, data: { ...success.data, already_done: true } }), [])
  assert.deepEqual(await claim({ ok: true, data: { credited_ut: '60' } }), [])
  for (const credited_ut of ['0', '-2', null, true, 'not a number']) {
    assert.deepEqual(await claim({ ok: true, data: { ...success.data, credited_ut } }), [])
  }
})

test('已签状态总有完成标识，仅未绑定时引导下载，原推广条仅面向未开放账号', () => {
  const { exports } = load('127.0.0.1')
  const widget = source.slice(source.indexOf('function promoBanner(s)'), source.indexOf('function moreActionsSection(s)'))
  const status = { client_features: { dsh_model_market: true } }
  const view = {
    wallet: { checked_in_today: true, client_binding_eligible: false, other_checkin_today_ut: '5.00' },
    credited: '', walletError: false, promoDismissed: false, promoImpressionSent: true, dailyExpanded: false,
    t: key => key, icon: name => name, openDownload() {}, DOWNLOAD_FALLBACK_URL: '#',
    el: (tag, attrs, ...children) => ({ tag, attrs, children, appendChild(node) { children.push(node) } }),
    dailyCredited: exports.dailyCredited, dailyReward: exports.dailyReward, rewardCny: exports.rewardCny,
    dshModelMarketEnabled: exports.dshModelMarketEnabled,
  }
  vm.runInNewContext(widget, view)
  assert.equal(view.promoBanner(status), null)
  assert.equal(view.promoBanner({}).attrs.class, 'urm-promo')
  const card = () => JSON.stringify(view.dailyCard(status))
  assert.match(card(), /urm-daily-stamp/)
  assert.match(card(), /checkin.nextBind/)
  assert.match(card(), /checkin_go_bind/)
  assert.doesNotMatch(card(), /checkin_claim/)
  view.wallet.client_binding_eligible = true
  delete view.wallet.other_checkin_today_ut
  assert.match(card(), /urm-daily-stamp/)
  assert.match(card(), /checkin.done/)
  assert.match(card(), /checkin.calendar/)
  assert.doesNotMatch(card(), /checkin_go_bind|checkin.doubled/)
})

test('签到卡片区分双倍与直接签到，余额只在广场展示，抵扣说明沿用模型广场入口和埋点', () => {
  const { exports } = load('127.0.0.1')
  const widget = source.slice(source.indexOf('function openMarketFromPanel('), source.indexOf('function moreActionsSection(s)'))
  const wallet = { checked_in_today: false, client_binding_eligible: false, streak_day: 3,
    base_reward_ut: 5, expected_streak_bonus_ut: 0, available_ut: '1449.97' }
  let download, opened = 0, claims = 0, prevented = 0
  const view = {
    wallet, walletPending: false, walletError: false, credited: '', promoDismissed: false, dailyExpanded: false,
    t: exports.makeT('zh'), icon: () => null,
    openDownload: text => { download = text }, claimDaily: () => { claims++ },
    o: { openModelMarket: () => { opened++; return true } },
    el: (tag, attrs, ...children) => ({ tag, attrs, children, appendChild(node) { children.push(node) } }),
    dailyCredited: exports.dailyCredited, dailyReward: exports.dailyReward, rewardCny: exports.rewardCny,
  }
  vm.runInNewContext(widget, view)
  const url = 'https://m.uumit.com/capabilities/models'
  function render(rate) {
    const actions = {}
    const regions = {}
    function content(node) {
      if (!node || typeof node === 'string') return node || ''
      if (node.attrs.class) regions[node.attrs.class] = node
      const id = node.attrs['data-j-id']
      if (id) {
        assert.ok(!actions[id])
        actions[id] = node.attrs
      }
      if (node.attrs.hidden) return ''
      return node.attrs.text || node.children.map(content).join('')
    }
    const text = content(view.dailyCard({}, url, rate))
    assert.doesNotMatch(text, /可用|1449\.97/)
    assert.match(text, /UT 可直接抵扣模型调用费/)
    return { text, actions, regions }
  }
  function toggleCalendar(actions) {
    const button = actions.checkin_calendar
    button.onclick({ currentTarget: { setAttribute(key, value) { button[key] = value } } })
    assert.equal(button['aria-expanded'], String(view.dailyExpanded))
  }
  const { text, actions } = render()
  assert.equal(actions.checkin_calendar['aria-label'], '签到规则')
  toggleCalendar(actions)
  assert.match(render().text, /UTC 00:00.*当天已签不补发/)
  toggleCalendar(actions)
  assert.doesNotMatch(render().text, /UTC 00:00/)
  assert.match(text, /绑定电脑版，今天领10UT/)
  assert.match(text, /下载电脑版领双倍插件签到领 5 UT/)
  assert.match(render(250).text, /今天领10UT≈¥0.04.*插件签到领 5 UT ≈¥0.02/)
  assert.doesNotMatch(text, /电脑版加成/)
  actions.checkin_go_bind.onclick()
  assert.match(download, /同一账号绑定电脑版.*基础奖励翻倍/)
  assert.equal(claims, 0)
  actions.checkin_claim.onclick()
  assert.equal(claims, 1)
  const link = actions.model_market_open
  assert.equal(link.href, url)
  link.onclick({ preventDefault() { prevented++ } })
  link.onclick({ metaKey: true, preventDefault: assert.fail })
  assert.equal(opened, 1)
  assert.equal(prevented, 1)
  wallet.streak_day = 6
  wallet.expected_streak_bonus_ut = 50
  assert.match(render().text, /含连签奖励 50 UT.*今天领60UT.*基础奖励翻倍.*插件签到领 55 UT/)
  wallet.client_binding_eligible = true
  wallet.expected_binding_bonus_ut = 5
  assert.match(render().text, /今日签到可领60UT基础签到 5 UT电脑版加成 \+5 UT连签 \+50 UT.*签到领取/)
  assert.ok(!render().actions.checkin_go_bind)
  wallet.expected_streak_bonus_ut = 0
  assert.match(render().text, /今日签到可领10UT基础签到 5 UT电脑版加成 \+5 UT/)
  wallet.checked_in_today = true
  wallet.streak_day = 7
  // 已签到时只用历史到账和加成，运营调价和当天补绑均不改变回执。
  wallet.base_reward_ut = 20
  wallet.expected_binding_bonus_ut = 0
  wallet.credited_today_ut = '60.00'
  wallet.binding_bonus_today_ut = '5.00'
  assert.match(render().text, /已领双倍奖励60UT基础签到 5 UT电脑版加成 \+5 UT连签 \+50 UT/)
  assert.match(render(250).text, /已领双倍奖励60UT≈¥0.24/)
  const completed = render()
  assert.equal(completed.actions.checkin_calendar['aria-label'], '签到日历')
  assert.match(completed.text, /去用模型/)
  assert.ok(!completed.actions.checkin_claim && !completed.actions.checkin_go_bind)
  assert.equal(completed.regions['urm-daily-track'].attrs.hidden, true)
  assert.equal(completed.actions.model_market_open.href, url)
  toggleCalendar(completed.actions)
  assert.equal(completed.regions['urm-daily-track'].hidden, false)
  assert.match(render().text, /第 1 天.*今天第 7 天.*UTC 00:00/)
  toggleCalendar(completed.actions)
  assert.equal(completed.regions['urm-daily-track'].hidden, true)
  wallet.credited_today_ut = '10.00'
  assert.match(render().text, /已领双倍奖励10UT基础签到 5 UT电脑版加成 \+5 UT/)
  assert.doesNotMatch(render().text, /连签 \+/)
  wallet.binding_bonus_today_ut = '0.00'
  assert.doesNotMatch(render().text, /电脑版加成|已领双倍奖励/)
  assert.match(render().text, /今日已签到10UT/)
  wallet.client_binding_eligible = false
  wallet.credited_today_ut = '55.00'
  assert.match(render().text, /今日已领 55 UT.*下次签到基础奖励翻倍.*下载电脑版/)
  assert.match(render(250).text, /今日已领 55 UT ≈¥0.22/)
  assert.ok(!render().actions.checkin_claim)
})

test('改名只替换独立应用域名的地址名，保留 dsh--、平台后缀与端口，旧路径不显示预览', () => {
  const start = source.indexOf('function renameTarget(')
  const end = source.indexOf('function showRename(', start)
  const target = vm.runInNewContext(source.slice(start, end) + 'renameTarget', { URL })
  const status = {
    state: 'paired', device: { handle: 'jensen-dsh' }, rename_ideas: ['jensen', 'jensen-mac', 'jensen-ai', 'my-mac'], web_base: 'https://web.example.org/',
    service: { full_access: true, entry_url: 'https://dsh--jensen-dsh.example.org:8443/' },
  }
  const result = target(status)
  assert.equal(result.href, 'https://web.example.org/address?rename=jensen-dsh')
  assert.deepEqual(plain(result.ideas), ['jensen', 'jensen-mac', 'jensen-ai'])
  const forHandle = handle => ({ ...status, device: { handle },
    service: { full_access: true, entry_url: 'https://dsh--' + handle + '.cn.test/' } })
  const long = forHandle('v5shya-jensenwang-mac-mini')
  assert.deepEqual(plain(target(long).ideas), ['jensen', 'jensen-mac', 'jensen-ai'])
  assert.deepEqual(plain(target(forHandle('jensen')).ideas), ['jensen-mac', 'jensen-ai', 'my-mac'])
  assert.deepEqual(plain(target({ ...long, rename_ideas: undefined }).ideas), ['my-pc', 'my-desk', 'my-ai'])
  assert.equal(result.suffix, '.example.org:8443')
  assert.equal(result.host, 'dsh--jensen-dsh.example.org:8443')
  assert.equal(target({ ...status, web_base: 'file:///tmp/' }), null)
  assert.equal(target({ ...status, device: { handle: 'other' } }), null)
  assert.equal(target({ ...status, service: { ...status.service, full_access: false } }), null)
  assert.equal(target({ ...status, service: { full_access: true, entry_url: 'https://jensen-dsh.example.org/s/dsh/' } }), null)
})

test('应用邀请仅通过链接和二维码分享，撤销对应邀请后清除两者', () => {
  const { exports } = load('127.0.0.1')
  const invite = { invite_id: 'latest', invite_url: 'https://test.example/_uumit/invite/1234567890abcdef?open=1', qr_data_url: 'data:image/svg+xml,test' }
  const state = { management: {
    features: { grant_by_contact: true },
    invites: ['older', 'latest'].map(invite_id => ({ invite_id, status: 'active', service_name: 'dsh', expires_at: '2030-01-01' })),
    grants: [{ status: 'active', service_name: 'dsh', grantee: { nickname: '小明' } }],
  } }
  let actions, image, copied, drawn, download
  const canvas = {
    getContext: () => ({ drawImage: (...args) => { drawn = args } }),
    toDataURL: type => 'data:' + type + ';base64,test',
  }
  const view = {
    state, t: exports.makeT('zh'), i18n: {}, i18nIntl: () => 'zh-CN', icon: () => null,
    el(tag, attrs, ...childNodes) {
      if (attrs?.['data-j-id']) (actions[attrs['data-j-id']] ??= []).push(attrs)
      if (tag === 'img') image = attrs
      return { attrs, childNodes, complete: true, naturalWidth: 148, value: attrs?.value, appendChild: n => childNodes.push(n),
        addEventListener: (name, fn) => { attrs['on' + name] = fn } }
    },
    copy: text => { copied = text },
    document: { createElement: tag => tag === 'canvas' ? canvas : null },
    shareTriggerDownload: (...args) => { download = args },
    clearTimeout() {}, setTimeout() {},
    act: (method, path, body, after) => after(path === '/invites' ? invite : null),
  }
  vm.runInNewContext(source.slice(source.indexOf('function copyButton('), source.indexOf('function card(cls)')) +
    source.slice(source.indexOf('function inviteQrExport('), source.indexOf('function updateBlocking(')), view)
  function render() {
    actions = {}
    image = null
    return JSON.stringify(view.sharingBlock({ service: { tier: 'granted' } }))
  }
  assert.doesNotMatch(render(), /手机号|member_contact|member_search|grant_create/)
  assert.ok(actions.grant_revoke)
  assert.equal(image, null)
  actions.invite_create[0].onclick()
  assert.ok(render().includes(invite.invite_url))
  assert.equal(image.src, invite.qr_data_url)
  actions.invite_qr_save[0].onclick()
  assert.equal(drawn[0].attrs.src, invite.qr_data_url)
  assert.deepEqual(drawn.slice(1), [0, 0, 1024, 1024])
  assert.deepEqual(download, ['data:image/png;base64,test', 'uumit-dsh-invite.png', false])
  actions.invite_copy[0].onclick()
  assert.equal(copied, invite.invite_url)
  actions.invite_revoke[0].onclick()
  assert.ok(render().includes(invite.invite_url))
  actions.invite_revoke[1].onclick()
  assert.ok(!render().includes(invite.invite_url))
  assert.equal(image, null)
  assert.equal(actions.invite_qr_save, undefined)
})

test('扫码连接成功后提醒手机使用同一个微信', () => {
  const { exports } = load('127.0.0.1')
  assert.match(exports.makeT('zh')('connectedGuide.login'), /同一个微信登录 Harness Mobile/)
  assert.match(exports.makeT('en')('connectedGuide.login'), /same WeChat account/)
})
