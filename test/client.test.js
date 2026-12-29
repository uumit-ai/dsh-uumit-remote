import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const here = dirname(fileURLToPath(import.meta.url))
// vm 上下文里创建的对象原型不同，按值比较
const plain = (v) => JSON.parse(JSON.stringify(v))
const source = readFileSync(join(here, '..', 'client.js'), 'utf8')
const pkg = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'))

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
  assert.equal(exports.makeT('en')('pair.expires', { time: '10:00' }), 'The QR code is valid until 10:00. A new one is generated automatically after it expires.')
  // 未提供的语言与缺失 key 回退到英文，再回退到 key 本身
  assert.equal(exports.makeT('ja')('entry.label'), 'Remote access')
  assert.equal(exports.makeT('en')('unknown.key'), 'unknown.key')
  assert.equal(exports.detectBrowserLocale({ languages: ['zh-CN', 'en-US'] }), 'zh')
  assert.equal(exports.detectBrowserLocale({ language: 'en-GB' }), 'en')
  assert.equal(exports.detectBrowserLocale({ languages: ['ja-JP'] }), 'en')
  assert.equal(exports.detectBrowserLocale({}), 'zh')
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
  assert.equal(registered.length, 1)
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

test('注册邀请分享：文案带上 DSH 插件与个人邀请链接，奖励生效时补充 UT 说明', () => {
  const { exports } = load('127.0.0.1')
  assert.equal(exports.shareInviteText(null), '')
  assert.equal(exports.shareInviteText({ invite_url: '' }), '')
  const url = 'https://m.uumit.com/join?code=ABC123&invite_code=ABC123'
  const plainText = exports.shareInviteText({ invite_url: url, reward: { enabled: false } })
  assert.match(plainText, /邀请你加入 UUMit/)
  assert.match(plainText, /DeepSeek Harness 远程访问插件/)
  assert.ok(plainText.endsWith('：' + url))
  assert.ok(!plainText.includes('UT'))
  const rewardText = exports.shareInviteText({ invite_url: url, reward: { enabled: true, invitee_amount_ut: '200.00' } })
  assert.match(rewardText, /200\.00 UT/)
  assert.ok(rewardText.endsWith(url))
  const en = exports.makeT('en')
  const enPlain = exports.shareInviteText({ invite_url: url, reward: { enabled: false } }, en)
  assert.match(enPlain, /Join me on UUMit/)
  assert.ok(enPlain.endsWith(': ' + url))
  const enReward = exports.shareInviteText({ invite_url: url, reward: { enabled: true, invitee_amount_ut: '200.00' } }, en)
  assert.match(enReward, /200\.00 UT/)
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
